
export interface BPMDataPoint {
  bpm: number;
  timestamp: number;
}

export interface RRDataPoint {
  rr: number;
  timestamp: number;
}

export function createBPMChart(canvasId: string, bpmData: BPMDataPoint[]): void {
  const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  
  canvas.width = 800;
  canvas.height = 400;
  
  if (!bpmData || bpmData.length === 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
    return;
  }
  
  const padding = 40;
  const chartWidth = canvas.width - 2 * padding;
  const chartHeight = canvas.height - 2 * padding;
  
  const minBPM = Math.min(...bpmData.map(d => d.bpm));
  const maxBPM = Math.max(...bpmData.map(d => d.bpm));
  const range = maxBPM - minBPM || 1;
  
  // Clear canvas
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Draw grid
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const y = padding + (chartHeight / 5) * i;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(canvas.width - padding, y);
    ctx.stroke();
  }
  
  // Draw BPM line
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 2;
  ctx.beginPath();
  
  bpmData.forEach((point, index) => {
    const x = padding + (chartWidth / (bpmData.length - 1 || 1)) * index;
    const y = padding + chartHeight - ((point.bpm - minBPM) / range) * chartHeight;
    
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
    
    // Draw point
    ctx.fillStyle = '#60a5fa';
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  });
  
  ctx.stroke();
  
  // Draw labels
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '12px Arial';
  ctx.textAlign = 'center';
  
  // X-axis labels
  for (let i = 0; i <= 5; i++) {
    const x = padding + (chartWidth / 5) * i;
    ctx.fillText(`${Math.floor((bpmData.length / 5) * i)}`, x, canvas.height - 10);
  }
  
  // Y-axis labels
  ctx.textAlign = 'right';
  for (let i = 0; i <= 5; i++) {
    const y = padding + (chartHeight / 5) * (5 - i);
    const value = minBPM + (range / 5) * i;
    ctx.fillText(Math.round(value).toString(), padding - 10, y + 4);
  }
  
  // Title
  ctx.fillStyle = '#a78bfa';
  ctx.font = 'bold 16px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('BPM vs Tiempo', canvas.width / 2, 20);
}

export function createRRChart(canvasId: string, rrData: RRDataPoint[]): void {
  const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  
  canvas.width = 800;
  canvas.height = 400;
  
  if (!rrData || rrData.length === 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
    return;
  }
  
  const padding = 40;
  const chartWidth = canvas.width - 2 * padding;
  const chartHeight = canvas.height - 2 * padding;
  
  const minRR = Math.min(...rrData.map(d => d.rr));
  const maxRR = Math.max(...rrData.map(d => d.rr));
  const range = maxRR - minRR || 1;
  
  // Clear canvas
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Draw grid
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const y = padding + (chartHeight / 5) * i;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(canvas.width - padding, y);
    ctx.stroke();
  }
  
  // Draw RR line
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2;
  ctx.beginPath();
  
  rrData.forEach((point, index) => {
    const x = padding + (chartWidth / (rrData.length - 1 || 1)) * index;
    const y = padding + chartHeight - ((point.rr - minRR) / range) * chartHeight;
    
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
    
    // Draw point
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  });
  
  ctx.stroke();
  
  // Draw labels
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '12px Arial';
  ctx.textAlign = 'center';
  
  // X-axis labels
  for (let i = 0; i <= 5; i++) {
    const x = padding + (chartWidth / 5) * i;
    ctx.fillText(`${Math.floor((rrData.length / 5) * i)}`, x, canvas.height - 10);
  }
  
  // Y-axis labels
  ctx.textAlign = 'right';
  for (let i = 0; i <= 5; i++) {
    const y = padding + (chartHeight / 5) * (5 - i);
    const value = minRR + (range / 5) * i;
    ctx.fillText(Math.round(value).toString(), padding - 10, y + 4);
  }
  
  // Title
  ctx.fillStyle = '#a78bfa';
  ctx.font = 'bold 16px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('RR Intervals vs Tiempo', canvas.width / 2, 20);
}

export interface HRVMetrics {
  sdnn: number;
  rmssd: number;
  pnn50: number;
}

export function createHRVBarChart(canvasId: string, metrics: HRVMetrics): void {
  const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  
  canvas.width = 800;
  canvas.height = 400;
  
  if (!metrics) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('No hay datos disponibles', canvas.width / 2, canvas.height / 2);
    return;
  }
  
  const padding = 60;
  const barWidth = 100;
  const spacing = 40;
  const chartHeight = canvas.height - 2 * padding;
  
  const bars = [
    { label: 'SDNN', value: metrics.sdnn, max: 200, color: '#60a5fa' },
    { label: 'RMSSD', value: metrics.rmssd, max: 100, color: '#10b981' },
    { label: 'pNN50', value: metrics.pnn50, max: 50, color: '#a78bfa' }
  ];
  
  // Clear canvas
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Draw bars
  bars.forEach((bar, index) => {
    const x = padding + index * (barWidth + spacing);
    const height = (bar.value / bar.max) * chartHeight;
    const y = padding + chartHeight - height;
    
    // Draw bar
    ctx.fillStyle = bar.color;
    ctx.fillRect(x, y, barWidth, height);
    
    // Draw value
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(bar.value.toFixed(1), x + barWidth / 2, y - 10);
    
    // Draw label
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '12px Arial';
    ctx.fillText(bar.label, x + barWidth / 2, canvas.height - 20);
  });
  
  // Title
  ctx.fillStyle = '#a78bfa';
  ctx.font = 'bold 16px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('Métricas HRV', canvas.width / 2, 30);
}

