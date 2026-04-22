import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { getAllPlayerProfiles } from '../../utils/syncStorage';
import { getAllImportedStudents } from '../../utils/syncStorage';
import { getAllImportedStudentsFromFirestore } from '../../utils/firestoreStorage';
import { getAllCompletePlayerDataFromFirestore } from '../../utils/firestoreStorage';
import type { PlayerProfile, ImportedStudent, CompletePlayerData } from '../../types';

interface ChartsScreenProps {
  onBack: () => void;
}

export default function ChartsScreen({ onBack }: ChartsScreenProps) {
  const [showFormulas, setShowFormulas] = useState(false);
  const [showCharts, setShowCharts] = useState(true);
  const [chartType, setChartType] = useState<'digital' | 'pretest' | 'posttest'>('pretest');
  const [digitalUsers, setDigitalUsers] = useState<PlayerProfile[]>([]);
  const [importedUsers, setImportedUsers] = useState<ImportedStudent[]>([]);
  const [completeData, setCompleteData] = useState<CompletePlayerData[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Referencias para gráficas de datos digitales
  const starsChartRef = useRef<HTMLCanvasElement>(null);
  const timeChartRef = useRef<HTMLCanvasElement>(null);
  const ageChartRef = useRef<HTMLCanvasElement>(null);
  const methodChartRef = useRef<HTMLCanvasElement>(null);
  
  // Referencias para gráficas de pre-test
  const correctAnswersChartRef = useRef<HTMLCanvasElement>(null);
  const studyTimeChartRef = useRef<HTMLCanvasElement>(null);
  const studyMethodChartRef = useRef<HTMLCanvasElement>(null);
  const imiInterestChartRef = useRef<HTMLCanvasElement>(null);
  const imiEffortChartRef = useRef<HTMLCanvasElement>(null);
  const imiPressureChartRef = useRef<HTMLCanvasElement>(null);
  const ageDistributionChartRef = useRef<HTMLCanvasElement>(null);
  const questionPerformanceChartRef = useRef<HTMLCanvasElement>(null);
  
  // Referencias para gráficas de post-test
  const postTestIMIInterestRef = useRef<HTMLCanvasElement>(null);
  const postTestIMIEffortRef = useRef<HTMLCanvasElement>(null);
  const postTestIMIPressureRef = useRef<HTMLCanvasElement>(null);
  const postTestIMIComparisonRef = useRef<HTMLCanvasElement>(null);
  const postTestFinalAnswersRef = useRef<HTMLCanvasElement>(null);
  const postTestGamePerformanceRef = useRef<HTMLCanvasElement>(null);
  const postTestStarsVsIMIRef = useRef<HTMLCanvasElement>(null);
  const postTestTimeVsIMIRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (showCharts) {
      setTimeout(() => {
        if (chartType === 'pretest' && importedUsers.length > 0) {
          drawPretestCharts();
        } else if (chartType === 'digital' && completeData.length > 0) {
          drawDigitalCharts();
        } else if (chartType === 'posttest') {
          const hasPostTestData = completeData.some(player => 
            player.finalSurveyAnswers && player.finalSurveyAnswers.length > 0
          );
          if (hasPostTestData) {
            drawPosttestCharts();
          }
        }
      }, 100);
    }
  }, [importedUsers, completeData, showCharts, chartType]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [digital, importedLocal, importedFirestore, complete] = await Promise.all([
        getAllPlayerProfiles(),
        getAllImportedStudents(),
        getAllImportedStudentsFromFirestore().catch(() => []),
        getAllCompletePlayerDataFromFirestore().catch(() => [])
      ]);
    setDigitalUsers(digital);
      // Combinar datos importados locales y de Firestore
      const allImported = [...importedFirestore, ...importedLocal];
      // Eliminar duplicados por studentId
      const uniqueImported = allImported.filter((student, index, self) =>
        index === self.findIndex(s => s.studentId === student.studentId)
      );
      setImportedUsers(uniqueImported);
      setCompleteData(complete);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const drawPretestCharts = () => {
    drawCorrectAnswersChart();
    drawStudyTimeChart();
    drawStudyMethodChart();
    drawIMICharts();
    drawAgeDistributionChart();
    drawQuestionPerformanceChart();
  };

  const drawDigitalCharts = () => {
    drawStarsChart();
    drawTimeChart();
    drawAgeChart();
    drawMethodChart();
  };

  const drawPosttestCharts = () => {
    drawPostTestIMICharts();
    drawPostTestFinalAnswersChart();
    drawPostTestGamePerformanceChart();
    drawPostTestStarsVsIMIChart();
    drawPostTestTimeVsIMIChart();
    drawPostTestIMIComparisonChart();
  };

  const drawCorrectAnswersChart = () => {
    const canvas = correctAnswersChartRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 700;
    canvas.height = 350;
    
    // Distribución de respuestas correctas
    const scoreDistribution: Record<number, number> = {};
    
    importedUsers.forEach(student => {
      const score = student.totalCorrect || 0;
      scoreDistribution[score] = (scoreDistribution[score] || 0) + 1;
    });
    
    const scores = Object.keys(scoreDistribution).map(Number).sort((a, b) => a - b);
    const counts = scores.map(s => scoreDistribution[s]);
    const maxCount = Math.max(...counts, 1);
    
    if (scores.length === 0 || maxCount === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
      return;
    }
    
    const padding = 60;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    const barWidth = chartWidth / scores.length - 5;
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    scores.forEach((score, idx) => {
      const count = counts[idx];
      const height = (count / maxCount) * chartHeight;
      const x = padding + idx * (barWidth + 5);
      const y = padding + chartHeight - height;
      
      // Color según el rendimiento
      let color = '#ef4444';
      if (score >= 8) color = '#10b981';
      else if (score >= 5) color = '#f59e0b';
      
      ctx.fillStyle = color;
      ctx.fillRect(x, y, barWidth, height);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(count.toString(), x + barWidth / 2, y - 5);
      
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11px Arial';
      ctx.fillText(score.toString(), x + barWidth / 2, canvas.height - 10);
    });
    
    // Título y ejes
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Distribución de Respuestas Correctas (Pre-test)', canvas.width / 2, 25);
    
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Número de Respuestas Correctas', canvas.width / 2, canvas.height - 25);
    ctx.textAlign = 'right';
    ctx.save();
    ctx.translate(15, canvas.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Número de Estudiantes', 0, 0);
    ctx.restore();
  };

  const drawStudyTimeChart = () => {
    const canvas = studyTimeChartRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 600;
    canvas.height = 350;
    
    const timeGroups: Record<string, number> = {
      '1': 0,
      '2': 0,
      '3': 0,
      '4': 0,
      '5': 0
    };
    
    importedUsers.forEach(student => {
      const time = student.studyTime || '';
      const value = time.trim().charAt(0); // Obtener primer carácter
      if (timeGroups.hasOwnProperty(value)) {
        timeGroups[value]++;
      }
    });
    
    const labels = ['1 = No estudio', '2 = Menos de 1h', '3 = 1-3 horas', '4 = 4-6 horas', '5 = Más de 6h'];
    const values = Object.values(timeGroups);
    const maxCount = Math.max(...values, 1);
    
    if (maxCount === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
      return;
    }
    
    const padding = 80;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding - 60;
    const barWidth = chartWidth / labels.length - 10;
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    labels.forEach((label, idx) => {
      const count = values[idx];
      const height = (count / maxCount) * chartHeight;
      const x = padding + idx * (barWidth + 10);
      const y = padding + chartHeight - height;
      
      ctx.fillStyle = '#a78bfa';
      ctx.fillRect(x, y, barWidth, height);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(count.toString(), x + barWidth / 2, y - 5);
      
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '9px Arial';
      ctx.save();
      ctx.translate(x + barWidth / 2, canvas.height - 40);
      ctx.rotate(-Math.PI / 4);
      ctx.textAlign = 'right';
      ctx.fillText(label, 0, 0);
      ctx.restore();
    });
    
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Tiempo de Estudio (Pre-test)', canvas.width / 2, 25);
  };

  const drawStudyMethodChart = () => {
    const canvas = studyMethodChartRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 700;
    canvas.height = 350;
    
    const methodGroups: Record<string, number> = {};
    
    importedUsers.forEach(student => {
      const method = student.studyMethod || '';
      const value = method.trim().charAt(0) || 'No especificado';
      methodGroups[value] = (methodGroups[value] || 0) + 1;
    });
    
    const methodLabels: Record<string, string> = {
      '1': 'No uso método',
      '2': 'Repaso apuntes',
      '3': 'Ejercicios prácticos',
      '4': 'Material adicional/videos',
      '5': 'Varios métodos',
      '6': 'Juegos educativos',
      '7': 'Otro'
    };
    
    const methods = Object.keys(methodGroups).sort();
    const values = methods.map(m => methodGroups[m]);
    const maxCount = Math.max(...values, 1);
    
    if (maxCount === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
      return;
    }
    
    const padding = 80;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding - 60;
    const barWidth = Math.min(90, chartWidth / methods.length - 5);
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const colors = ['#60a5fa', '#a78bfa', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4'];
    
    methods.forEach((method, idx) => {
      const count = values[idx];
      const height = (count / maxCount) * chartHeight;
      const x = padding + idx * (barWidth + 5);
      const y = padding + chartHeight - height;
      
      ctx.fillStyle = colors[idx % colors.length];
      ctx.fillRect(x, y, barWidth, height);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(count.toString(), x + barWidth / 2, y - 5);
      
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '9px Arial';
      ctx.save();
      ctx.translate(x + barWidth / 2, canvas.height - 40);
      ctx.rotate(-Math.PI / 4);
      ctx.textAlign = 'right';
      const label = methodLabels[method] || method;
      ctx.fillText(label.length > 15 ? label.substring(0, 15) + '...' : label, 0, 0);
      ctx.restore();
    });
    
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Métodos de Estudio (Pre-test)', canvas.width / 2, 25);
  };

  const drawIMICharts = () => {
    drawIMIChart(imiInterestChartRef, 'Interés/Disfrute', 'interest');
    drawIMIChart(imiEffortChartRef, 'Esfuerzo/Importancia', 'effort');
    drawIMIChart(imiPressureChartRef, 'Presión/Tensión', 'pressure');
  };

  const drawIMIChart = (canvasRef: React.RefObject<HTMLCanvasElement>, title: string, scoreType: 'interest' | 'effort' | 'pressure') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 600;
    canvas.height = 300;
    
    // Distribución de valores IMI (1-7 o 1-5)
    const distribution: Record<number, number> = {};
    let total = 0;
    
    importedUsers.forEach(student => {
      if (student.imiScores) {
        const value = Math.round(student.imiScores[scoreType] || 0);
        if (value > 0) {
          distribution[value] = (distribution[value] || 0) + 1;
          total++;
        }
      }
    });
    
    if (total === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
      return;
    }
    
    const values = Object.keys(distribution).map(Number).sort((a, b) => a - b);
    const counts = values.map(v => distribution[v]);
    const maxCount = Math.max(...counts, 1);
    
    const padding = 50;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    const barWidth = chartWidth / values.length - 5;
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const color = scoreType === 'interest' ? '#60a5fa' : scoreType === 'effort' ? '#10b981' : '#ef4444';
    
    values.forEach((value, idx) => {
      const count = counts[idx];
      const height = (count / maxCount) * chartHeight;
      const x = padding + idx * (barWidth + 5);
      const y = padding + chartHeight - height;
      
      ctx.fillStyle = color;
      ctx.fillRect(x, y, barWidth, height);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(count.toString(), x + barWidth / 2, y - 5);
      
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px Arial';
      ctx.fillText(value.toString(), x + barWidth / 2, canvas.height - 10);
    });
    
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`IMI - ${title}`, canvas.width / 2, 20);
  };

  const drawAgeDistributionChart = () => {
    const canvas = ageDistributionChartRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 600;
    canvas.height = 350;
    
    const ageGroups: Record<string, number> = {
      '15-17': 0,
      '18-20': 0,
      '21-23': 0,
      '24-26': 0,
      '27+': 0
    };
    
    importedUsers.forEach(student => {
      const age = student.age || 0;
      if (age >= 15 && age <= 17) ageGroups['15-17']++;
      else if (age >= 18 && age <= 20) ageGroups['18-20']++;
      else if (age >= 21 && age <= 23) ageGroups['21-23']++;
      else if (age >= 24 && age <= 26) ageGroups['24-26']++;
      else if (age >= 27) ageGroups['27+']++;
    });
    
    const groups = Object.keys(ageGroups);
    const values = Object.values(ageGroups);
    const maxCount = Math.max(...values, 1);
    
    if (maxCount === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
      return;
    }
    
    const padding = 50;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    const barWidth = chartWidth / groups.length - 10;
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    groups.forEach((group, idx) => {
      const count = values[idx];
      const height = (count / maxCount) * chartHeight;
      const x = padding + idx * (barWidth + 10);
      const y = padding + chartHeight - height;
      
      ctx.fillStyle = '#10b981';
      ctx.fillRect(x, y, barWidth, height);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(count.toString(), x + barWidth / 2, y - 5);
      
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px Arial';
      ctx.fillText(group, x + barWidth / 2, canvas.height - 10);
    });
    
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Distribución por Edad (Pre-test)', canvas.width / 2, 25);
  };

  const drawQuestionPerformanceChart = () => {
    const canvas = questionPerformanceChartRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 800;
    canvas.height = 400;
    
    // Calcular tasa de aciertos por pregunta (P1-P10)
    const questionPerformance: Record<number, { correct: number; total: number }> = {};
    
    importedUsers.forEach(student => {
      const answers = student.answers || {};
      Object.keys(answers).forEach(key => {
        const match = key.match(/P(\d+)/);
        if (match) {
          const questionNum = parseInt(match[1]);
          if (questionNum >= 1 && questionNum <= 10) {
            if (!questionPerformance[questionNum]) {
              questionPerformance[questionNum] = { correct: 0, total: 0 };
            }
            questionPerformance[questionNum].total++;
            // Asumimos que si hay respuesta, puede ser correcta (necesitarías las respuestas correctas)
            // Por ahora contamos todas como válidas
          }
        }
      });
    });
    
    const questions = Object.keys(questionPerformance).map(Number).sort((a, b) => a - b);
    
    if (questions.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No hay datos de preguntas disponibles', canvas.width / 2, canvas.height / 2);
      return;
    }
    
    const percentages = questions.map(q => {
      const data = questionPerformance[q];
      return data.total > 0 ? (data.correct / data.total) * 100 : 0;
    });
    
    const padding = 60;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    const barWidth = chartWidth / questions.length - 5;
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    questions.forEach((question, idx) => {
      const percent = percentages[idx];
      const height = (percent / 100) * chartHeight;
      const x = padding + idx * (barWidth + 5);
      const y = padding + chartHeight - height;
      
      const color = percent >= 70 ? '#10b981' : percent >= 50 ? '#f59e0b' : '#ef4444';
      ctx.fillStyle = color;
      ctx.fillRect(x, y, barWidth, height);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`${percent.toFixed(0)}%`, x + barWidth / 2, y - 5);
      
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11px Arial';
      ctx.fillText(`P${question}`, x + barWidth / 2, canvas.height - 10);
    });
    
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Rendimiento por Pregunta (Pre-test)', canvas.width / 2, 25);
  };

  // Funciones de gráficas digitales (mantener las existentes)
  const drawStarsChart = () => {
    const canvas = starsChartRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 600;
    canvas.height = 300;
    
    const starDistribution: Record<number, Record<number, number>> = {};
    
    completeData.forEach(player => {
      player.levelResults.forEach(level => {
        if (!starDistribution[level.level]) {
          starDistribution[level.level] = { 0: 0, 1: 0, 2: 0, 3: 0 };
        }
        starDistribution[level.level][level.stars] = (starDistribution[level.level][level.stars] || 0) + 1;
      });
    });
    
    const levels = Object.keys(starDistribution).map(Number).sort((a, b) => a - b);
    if (levels.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
      return;
    }
    
    const padding = 50;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    const barWidth = chartWidth / (levels.length * 4 + 1);
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const colors = ['#ef4444', '#f59e0b', '#eab308', '#10b981'];
    let x = padding;
    
    levels.forEach(level => {
      const data = starDistribution[level];
      const maxCount = Math.max(...Object.values(data), 1);
      
      [0, 1, 2, 3].forEach((stars, idx) => {
        const count = data[stars] || 0;
        const height = (count / maxCount) * chartHeight;
        const y = padding + chartHeight - height;
        
        ctx.fillStyle = colors[idx];
        ctx.fillRect(x, y, barWidth * 0.9, height);
        
        if (count > 0) {
          ctx.fillStyle = '#ffffff';
          ctx.font = '10px Arial';
          ctx.textAlign = 'center';
          ctx.fillText(count.toString(), x + barWidth * 0.45, y - 5);
        }
        
        x += barWidth;
      });
      x += barWidth * 0.5;
    });
    
    ['0 Estrellas', '1 Estrella', '2 Estrellas', '3 Estrellas'].forEach((label, idx) => {
      ctx.fillStyle = colors[idx];
      ctx.fillRect(canvas.width - 150, 20 + idx * 25, 15, 15);
      ctx.fillStyle = '#ffffff';
      ctx.font = '12px Arial';
      ctx.textAlign = 'left';
      ctx.fillText(label, canvas.width - 130, 32 + idx * 25);
    });
    
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Distribución de Estrellas por Nivel', canvas.width / 2, 15);
  };

  const drawTimeChart = () => {
    const canvas = timeChartRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 600;
    canvas.height = 300;
    
    const timeByLevel: Record<number, number[]> = {};
    
    completeData.forEach(player => {
      player.levelResults.forEach(level => {
        if (level.completed) {
          if (!timeByLevel[level.level]) {
            timeByLevel[level.level] = [];
          }
          timeByLevel[level.level].push(level.time);
        }
      });
    });
    
    const levels = Object.keys(timeByLevel).map(Number).sort((a, b) => a - b);
    if (levels.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
      return;
    }
    
    const averages = levels.map(level => {
      const times = timeByLevel[level];
      return times.reduce((a, b) => a + b, 0) / times.length;
    });
    
    const padding = 50;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    const maxTime = Math.max(...averages, 1);
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 3;
    ctx.beginPath();
    
    levels.forEach((level, idx) => {
      const x = padding + (idx / (levels.length - 1 || 1)) * chartWidth;
      const y = padding + chartHeight - (averages[idx] / maxTime) * chartHeight;
      
      if (idx === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
      
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`N${level}`, x, canvas.height - 10);
    });
    
    ctx.stroke();
    
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Tiempo Promedio por Nivel (segundos)', canvas.width / 2, 15);
  };

  const drawAgeChart = () => {
    const canvas = ageChartRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 600;
    canvas.height = 300;
    
    const ageGroups: Record<string, number> = {
      '15-17': 0,
      '18-20': 0,
      '21-23': 0,
      '24-26': 0,
      '27+': 0
    };
    
    completeData.forEach(player => {
      const age = player.age;
      if (age >= 15 && age <= 17) ageGroups['15-17']++;
      else if (age >= 18 && age <= 20) ageGroups['18-20']++;
      else if (age >= 21 && age <= 23) ageGroups['21-23']++;
      else if (age >= 24 && age <= 26) ageGroups['24-26']++;
      else if (age >= 27) ageGroups['27+']++;
    });
    
    const groups = Object.keys(ageGroups);
    const values = Object.values(ageGroups);
    const maxCount = Math.max(...values, 1);
    
    if (maxCount === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
      return;
    }
    
    const padding = 50;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    const barWidth = chartWidth / groups.length - 10;
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    groups.forEach((group, idx) => {
      const count = values[idx];
      const height = (count / maxCount) * chartHeight;
      const x = padding + idx * (barWidth + 10);
      const y = padding + chartHeight - height;
      
      ctx.fillStyle = '#10b981';
      ctx.fillRect(x, y, barWidth, height);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(count.toString(), x + barWidth / 2, y - 5);
      
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px Arial';
      ctx.fillText(group, x + barWidth / 2, canvas.height - 10);
    });
    
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Distribución por Edad', canvas.width / 2, 15);
  };

  const drawMethodChart = () => {
    const canvas = methodChartRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 600;
    canvas.height = 300;
    
    const methods: Record<string, number> = {};
    
    completeData.forEach(player => {
      const method = player.secondQuestionAnswer || 'No especificado';
      methods[method] = (methods[method] || 0) + 1;
    });
    
    const methodLabels = Object.keys(methods);
    const methodValues = Object.values(methods);
    const maxCount = Math.max(...methodValues, 1);
    
    if (maxCount === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
      return;
    }
    
    const padding = 50;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    const barWidth = Math.min(80, chartWidth / methodLabels.length - 10);
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const colors = ['#60a5fa', '#a78bfa', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];
    
    methodLabels.forEach((label, idx) => {
      const count = methodValues[idx];
      const height = (count / maxCount) * chartHeight;
      const x = padding + idx * (barWidth + 10);
      const y = padding + chartHeight - height;
      
      ctx.fillStyle = colors[idx % colors.length];
      ctx.fillRect(x, y, barWidth, height);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(count.toString(), x + barWidth / 2, y - 5);
      
      ctx.save();
      ctx.translate(x + barWidth / 2, canvas.height - 5);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '10px Arial';
      ctx.textAlign = 'right';
      const shortLabel = label.length > 15 ? label.substring(0, 15) + '...' : label;
      ctx.fillText(shortLabel, 0, 0);
      ctx.restore();
    });
    
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Métodos de Estudio Utilizados', canvas.width / 2, 15);
  };

  // ==================== GRÁFICAS DEL POST-TEST ====================
  
  const drawPostTestIMICharts = () => {
    drawPostTestIMIChart(postTestIMIInterestRef, 'Interés/Disfrute', 'interest');
    drawPostTestIMIChart(postTestIMIEffortRef, 'Esfuerzo/Importancia', 'effort');
    drawPostTestIMIChart(postTestIMIPressureRef, 'Presión/Tensión', 'pressure');
  };

  const drawPostTestIMIChart = (canvasRef: React.RefObject<HTMLCanvasElement>, title: string, scoreType: 'interest' | 'effort' | 'pressure') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 600;
    canvas.height = 350;
    
    // Recopilar todos los valores IMI del post-test
    const values: number[] = [];
    
    completeData.forEach(player => {
      player.finalSurveyAnswers.forEach(answer => {
        if (answer.imiScores) {
          const value = answer.imiScores[scoreType] || 0;
          if (value > 0) {
            values.push(value);
          }
        }
      });
    });
    
    if (values.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
      return;
    }
    
    // Distribución de valores
    const distribution: Record<number, number> = {};
    values.forEach(v => {
      const rounded = Math.round(v);
      distribution[rounded] = (distribution[rounded] || 0) + 1;
    });
    
    const scoreValues = Object.keys(distribution).map(Number).sort((a, b) => a - b);
    const counts = scoreValues.map(v => distribution[v]);
    const maxCount = Math.max(...counts, 1);
    
    const padding = 50;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    const barWidth = chartWidth / scoreValues.length - 5;
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const color = scoreType === 'interest' ? '#60a5fa' : scoreType === 'effort' ? '#10b981' : '#ef4444';
    
    scoreValues.forEach((value, idx) => {
      const count = counts[idx];
      const height = (count / maxCount) * chartHeight;
      const x = padding + idx * (barWidth + 5);
      const y = padding + chartHeight - height;
      
      ctx.fillStyle = color;
      ctx.fillRect(x, y, barWidth, height);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(count.toString(), x + barWidth / 2, y - 5);
      
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px Arial';
      ctx.fillText(value.toString(), x + barWidth / 2, canvas.height - 10);
    });
    
    // Promedio
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`IMI Post-test - ${title} (Promedio: ${avg.toFixed(2)})`, canvas.width / 2, 25);
  };

  const drawPostTestFinalAnswersChart = () => {
    const canvas = postTestFinalAnswersRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 800;
    canvas.height = 400;
    
    // Contar respuestas por pregunta
    const questionAnswers: Record<number, Record<string, number>> = {};
    
    completeData.forEach(player => {
      player.finalSurveyAnswers.forEach(answer => {
        const qIndex = answer.questionIndex;
        if (!questionAnswers[qIndex]) {
          questionAnswers[qIndex] = {};
        }
        const answerValue = answer.answer || 'Sin respuesta';
        questionAnswers[qIndex][answerValue] = (questionAnswers[qIndex][answerValue] || 0) + 1;
      });
    });
    
    const questions = Object.keys(questionAnswers).map(Number).sort((a, b) => a - b);
    
    if (questions.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
      return;
    }
    
    // Contar total de respuestas por pregunta
    const questionCounts = questions.map(q => {
      const answers = questionAnswers[q];
      return Object.values(answers).reduce((a, b) => a + b, 0);
    });
    
    const maxCount = Math.max(...questionCounts, 1);
    const padding = 60;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    const barWidth = chartWidth / questions.length - 5;
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    questions.forEach((question, idx) => {
      const count = questionCounts[idx];
      const height = (count / maxCount) * chartHeight;
      const x = padding + idx * (barWidth + 5);
      const y = padding + chartHeight - height;
      
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(x, y, barWidth, height);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(count.toString(), x + barWidth / 2, y - 5);
      
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11px Arial';
      ctx.fillText(`Q${question}`, x + barWidth / 2, canvas.height - 10);
    });
    
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Respuestas Finales por Pregunta (Post-test)', canvas.width / 2, 25);
  };

  const drawPostTestGamePerformanceChart = () => {
    const canvas = postTestGamePerformanceRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 700;
    canvas.height = 400;
    
    // Agrupar por niveles completados
    const performanceGroups: Record<number, number> = {
      0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0
    };
    
    completeData.forEach(player => {
      const completed = player.levelResults.filter(l => l.completed).length;
      performanceGroups[completed] = (performanceGroups[completed] || 0) + 1;
    });
    
    const levels = Object.keys(performanceGroups).map(Number);
    const counts = Object.values(performanceGroups);
    const maxCount = Math.max(...counts, 1);
    
    if (maxCount === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
      return;
    }
    
    const padding = 50;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    const barWidth = chartWidth / levels.length - 5;
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    levels.forEach((level, idx) => {
      const count = counts[idx];
      const height = (count / maxCount) * chartHeight;
      const x = padding + idx * (barWidth + 5);
      const y = padding + chartHeight - height;
      
      const color = level === 6 ? '#10b981' : level >= 3 ? '#60a5fa' : '#f59e0b';
      ctx.fillStyle = color;
      ctx.fillRect(x, y, barWidth, height);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(count.toString(), x + barWidth / 2, y - 5);
      
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px Arial';
      ctx.fillText(`${level}`, x + barWidth / 2, canvas.height - 10);
    });
    
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Niveles Completados (Jugadores con Post-test)', canvas.width / 2, 25);
  };

  const drawPostTestStarsVsIMIChart = () => {
    const canvas = postTestStarsVsIMIRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 700;
    canvas.height = 400;
    
    // Agrupar por estrellas totales y IMI promedio
    const starsGroups: Record<number, number[]> = {
      0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [], 8: [], 9: [], 10: [], 11: [], 12: [], 13: [], 14: [], 15: [], 16: [], 17: [], 18: []
    };
    
    completeData.forEach(player => {
      if (player.finalSurveyAnswers.length > 0) {
        const totalStars = player.levelResults.reduce((sum, level) => sum + (level.stars || 0), 0);
        const avgIMI = player.finalSurveyAnswers.reduce((sum, ans) => {
          const imiAvg = ans.imiScores ? 
            (ans.imiScores.interest + ans.imiScores.effort - ans.imiScores.pressure) / 3 : 0;
          return sum + imiAvg;
        }, 0) / player.finalSurveyAnswers.length;
        
        if (totalStars <= 18) {
          starsGroups[totalStars].push(avgIMI);
        }
      }
    });
    
    const stars = Object.keys(starsGroups).map(Number).filter(s => starsGroups[s].length > 0);
    
    if (stars.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
      return;
    }
    
    const averages = stars.map(s => {
      const values = starsGroups[s];
      return values.reduce((a, b) => a + b, 0) / values.length;
    });
    
    const padding = 60;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    const maxIMI = Math.max(...averages, 1);
    const barWidth = chartWidth / stars.length - 5;
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    stars.forEach((starCount, idx) => {
      const avgIMI = averages[idx];
      const height = (avgIMI / maxIMI) * chartHeight;
      const x = padding + idx * (barWidth + 5);
      const y = padding + chartHeight - height;
      
      ctx.fillStyle = '#a78bfa';
      ctx.fillRect(x, y, barWidth, height);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(avgIMI.toFixed(1), x + barWidth / 2, y - 5);
      
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '10px Arial';
      ctx.fillText(`${starCount}⭐`, x + barWidth / 2, canvas.height - 10);
    });
    
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('IMI Promedio vs Estrellas Totales', canvas.width / 2, 25);
  };

  const drawPostTestTimeVsIMIChart = () => {
    const canvas = postTestTimeVsIMIRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 700;
    canvas.height = 400;
    
    // Agrupar por tiempo total y IMI promedio
    const timeGroups: Array<{ time: number; imi: number }> = [];
    
    completeData.forEach(player => {
      if (player.finalSurveyAnswers.length > 0) {
        const totalTime = player.levelResults.reduce((sum, level) => sum + (level.time || 0), 0);
        const avgIMI = player.finalSurveyAnswers.reduce((sum, ans) => {
          const imiAvg = ans.imiScores ? 
            (ans.imiScores.interest + ans.imiScores.effort - ans.imiScores.pressure) / 3 : 0;
          return sum + imiAvg;
        }, 0) / player.finalSurveyAnswers.length;
        
        if (totalTime > 0 && avgIMI > 0) {
          timeGroups.push({ time: totalTime, imi: avgIMI });
        }
      }
    });
    
    if (timeGroups.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
      return;
    }
    
    // Ordenar por tiempo y crear grupos
    timeGroups.sort((a, b) => a.time - b.time);
    const groups: Array<{ minTime: number; maxTime: number; avgIMI: number; count: number }> = [];
    const groupSize = Math.max(1, Math.floor(timeGroups.length / 5));
    
    for (let i = 0; i < timeGroups.length; i += groupSize) {
      const group = timeGroups.slice(i, i + groupSize);
      if (group.length > 0) {
        const avgIMI = group.reduce((sum, g) => sum + g.imi, 0) / group.length;
        groups.push({
          minTime: group[0].time,
          maxTime: group[group.length - 1].time,
          avgIMI,
          count: group.length
        });
      }
    }
    
    const padding = 60;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    const maxIMI = Math.max(...groups.map(g => g.avgIMI), 1);
    const barWidth = chartWidth / groups.length - 5;
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    groups.forEach((group, idx) => {
      const height = (group.avgIMI / maxIMI) * chartHeight;
      const x = padding + idx * (barWidth + 5);
      const y = padding + chartHeight - height;
      
      ctx.fillStyle = '#10b981';
      ctx.fillRect(x, y, barWidth, height);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(group.avgIMI.toFixed(1), x + barWidth / 2, y - 5);
      
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '9px Arial';
      ctx.save();
      ctx.translate(x + barWidth / 2, canvas.height - 15);
      ctx.rotate(-Math.PI / 4);
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(group.minTime)}-${Math.round(group.maxTime)}s`, 0, 0);
      ctx.restore();
    });
    
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('IMI Promedio vs Tiempo Total en el Juego', canvas.width / 2, 25);
  };

  const drawPostTestIMIComparisonChart = () => {
    const canvas = postTestIMIComparisonRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 700;
    canvas.height = 400;
    
    // Comparar IMI promedio del post-test
    const imiData = {
      interest: [] as number[],
      effort: [] as number[],
      pressure: [] as number[]
    };
    
    completeData.forEach(player => {
      player.finalSurveyAnswers.forEach(answer => {
        if (answer.imiScores) {
          imiData.interest.push(answer.imiScores.interest || 0);
          imiData.effort.push(answer.imiScores.effort || 0);
          imiData.pressure.push(answer.imiScores.pressure || 0);
        }
      });
    });
    
    if (imiData.interest.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
      return;
    }
    
    const avgInterest = imiData.interest.reduce((a, b) => a + b, 0) / imiData.interest.length;
    const avgEffort = imiData.effort.reduce((a, b) => a + b, 0) / imiData.effort.length;
    const avgPressure = imiData.pressure.reduce((a, b) => a + b, 0) / imiData.pressure.length;
    
    const padding = 60;
    const barWidth = 120;
    const spacing = 40;
    const chartHeight = canvas.height - 2 * padding;
    const maxValue = 7;
    
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const bars = [
      { label: 'Interés', value: avgInterest, color: '#60a5fa' },
      { label: 'Esfuerzo', value: avgEffort, color: '#10b981' },
      { label: 'Presión', value: avgPressure, color: '#ef4444' }
    ];
    
    bars.forEach((bar, idx) => {
      const x = padding + idx * (barWidth + spacing);
      const height = (bar.value / maxValue) * chartHeight;
      const y = padding + chartHeight - height;
      
      ctx.fillStyle = bar.color;
      ctx.fillRect(x, y, barWidth, height);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(bar.value.toFixed(2), x + barWidth / 2, y - 10);
      
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px Arial';
      ctx.fillText(bar.label, x + barWidth / 2, canvas.height - 20);
    });
    
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Promedio IMI Post-test', canvas.width / 2, 30);
  };

  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="app-panel rounded-2xl p-8 max-w-7xl w-full max-h-[90vh] overflow-y-auto"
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
          Gráficas y Cálculos Generales
        </h2>

        <div className="flex gap-4 mb-6 justify-center flex-wrap">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setShowFormulas(!showFormulas);
              setShowCharts(false);
            }}
            className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
              showFormulas
                ? 'bg-blue-500 text-white'
                : 'bg-white/20 text-white hover:bg-white/30'
            }`}
          >
            Ver Fórmulas
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setShowCharts(!showCharts);
              setShowFormulas(false);
            }}
            className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
              showCharts
                ? 'bg-blue-500 text-white'
                : 'bg-white/20 text-white hover:bg-white/30'
            }`}
          >
            Ver Gráficas
          </motion.button>
          {showCharts && (
            <>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setChartType('pretest');
                }}
                className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                  chartType === 'pretest'
                    ? 'bg-green-500 text-white'
                    : 'bg-white/20 text-white hover:bg-white/30'
                }`}
              >
                📊 Pre-test
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setChartType('digital');
                }}
                className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                  chartType === 'digital'
                    ? 'bg-purple-500 text-white'
                    : 'bg-white/20 text-white hover:bg-white/30'
                }`}
              >
                🎮 Digital
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setChartType('posttest');
                }}
                className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                  chartType === 'posttest'
                    ? 'bg-pink-500 text-white'
                    : 'bg-white/20 text-white hover:bg-white/30'
                }`}
              >
                📋 Post-test
              </motion.button>
            </>
          )}
        </div>

        {loading && (
          <div className="text-center text-white py-8">
            <p>Cargando datos...</p>
          </div>
        )}

        {showFormulas && (
          <div className="bg-black/20 rounded-lg p-6 mb-6">
            <h3 className="text-2xl font-bold text-white mb-4">Fórmulas de Cálculo</h3>
            <div className="space-y-4 text-white/80">
              <div>
                <h4 className="text-lg font-semibold text-blue-400 mb-2">MeanRR</h4>
                <p>MeanRR = (1/N) * ΣRRi</p>
                <p className="text-sm text-white/60">Promedio de los intervalos RR</p>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-blue-400 mb-2">MeanHR</h4>
                <p>HR = 60,000 / MeanRR</p>
                <p className="text-sm text-white/60">Frecuencia cardíaca media</p>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-blue-400 mb-2">SDNN</h4>
                <p>SDNN = sqrt((1/(N-1)) * Σ(RRi - MeanRR)²)</p>
                <p className="text-sm text-white/60">Desviación estándar de los intervalos NN</p>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-blue-400 mb-2">RMSSD</h4>
                <p>RMSSD = sqrt((1/(N-1)) * Σ(RRi+1 - RRi)²)</p>
                <p className="text-sm text-white/60">Raíz media cuadrada de diferencias sucesivas</p>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-blue-400 mb-2">pNN50</h4>
                <p>pNN50 = (Nº de |RRi+1 - RRi| &gt; 50) / (N-1) * 100</p>
                <p className="text-sm text-white/60">Porcentaje de diferencias mayores a 50ms</p>
              </div>
            </div>
          </div>
        )}

        {showCharts && !loading && (
          <div className="space-y-6">
            {/* Estadísticas rápidas */}
          <div className="bg-black/20 rounded-lg p-6">
            <h3 className="text-2xl font-bold text-white mb-4">Estadísticas Generales</h3>
              <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-white/10 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-white mb-2">Usuarios Digitales</h4>
                <p className="text-3xl font-bold text-blue-400">{digitalUsers.length}</p>
              </div>
              <div className="bg-white/10 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-white mb-2">Usuarios Pre-test</h4>
                <p className="text-3xl font-bold text-green-400">{importedUsers.length}</p>
              </div>
              <div className="bg-white/10 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-white mb-2">Total de Usuarios</h4>
                <p className="text-3xl font-bold text-purple-400">{digitalUsers.length + importedUsers.length}</p>
              </div>
            </div>
            </div>

            {/* Gráficas del Pre-test */}
            {chartType === 'pretest' && importedUsers.length > 0 && (
              <div className="space-y-6">
                <h3 className="text-2xl font-bold text-white text-center">📊 Gráficas del Pre-test</h3>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={correctAnswersChartRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={studyTimeChartRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={studyMethodChartRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={ageDistributionChartRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={imiInterestChartRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={imiEffortChartRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={imiPressureChartRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={questionPerformanceChartRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                </div>
              </div>
            )}

            {/* Gráficas Digitales */}
            {chartType === 'digital' && completeData.length > 0 && (
              <div className="space-y-6">
                <h3 className="text-2xl font-bold text-white text-center">🎮 Gráficas del Juego Digital</h3>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={starsChartRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={timeChartRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={ageChartRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={methodChartRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                </div>
              </div>
            )}

            {/* Gráficas del Post-test */}
            {chartType === 'posttest' && completeData.some(player => player.finalSurveyAnswers && player.finalSurveyAnswers.length > 0) && (
              <div className="space-y-6">
                <h3 className="text-2xl font-bold text-white text-center">📋 Gráficas del Post-test</h3>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={postTestIMIInterestRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={postTestIMIEffortRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={postTestIMIPressureRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={postTestIMIComparisonRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={postTestFinalAnswersRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={postTestGamePerformanceRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={postTestStarsVsIMIRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                  <div className="bg-black/20 rounded-lg p-6">
                    <canvas ref={postTestTimeVsIMIRef} className="w-full" style={{ maxWidth: '100%', height: 'auto' }}></canvas>
                  </div>
                </div>
              </div>
            )}

            {/* Mensaje si no hay datos */}
            {chartType === 'pretest' && importedUsers.length === 0 && (
              <div className="bg-black/20 rounded-lg p-6 text-center">
                <p className="text-white/70">No hay datos del pre-test disponibles.</p>
                <p className="text-white/50 text-sm mt-2">Importa los datos desde el Panel de Importación.</p>
              </div>
            )}

            {chartType === 'digital' && completeData.length === 0 && (
              <div className="bg-black/20 rounded-lg p-6 text-center">
                <p className="text-white/70">No hay datos completos de jugadores para mostrar gráficas.</p>
                <p className="text-white/50 text-sm mt-2">Los datos aparecerán cuando los estudiantes completen el juego.</p>
              </div>
            )}

            {chartType === 'posttest' && !completeData.some(player => player.finalSurveyAnswers && player.finalSurveyAnswers.length > 0) && (
              <div className="bg-black/20 rounded-lg p-6 text-center">
                <p className="text-white/70">No hay datos del post-test disponibles.</p>
                <p className="text-white/50 text-sm mt-2">Los datos aparecerán cuando los estudiantes completen el juego y la encuesta final.</p>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 text-center">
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
