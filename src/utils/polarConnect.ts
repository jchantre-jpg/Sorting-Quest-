
const POLAR_SERVICE_UUID = '0000180d-0000-1000-8000-00805f9b34fb';
const POLAR_HR_CHARACTERISTIC_UUID = '00002a37-0000-1000-8000-00805f9b34fb';
const POLAR_BATTERY_CHARACTERISTIC_UUID = '00002a19-0000-1000-8000-00805f9b34fb';

interface BPMRecord {
  bpm: number;
  timestamp: number;
}

interface RRRecord {
  rr: number;
  timestamp: number;
}

// @ts-ignore - Bluetooth API types not available in all environments
let device: any = null;
// @ts-ignore
let server: any = null;
// @ts-ignore
let hrCharacteristic: any = null;
let currentBPM = 0;
let currentRR: number[] = [];
let bpmHistory: BPMRecord[] = [];
let rrHistory: RRRecord[] = [];
let isConnected = false;

export async function initPolarConnection(): Promise<boolean> {
  try {
    // @ts-ignore - Bluetooth API not in standard Navigator type
    if (!navigator.bluetooth) {
      throw new Error('Bluetooth no está disponible en este navegador');
    }

    console.log('Buscando dispositivos Polar H10...');
    
    // @ts-ignore
    device = await navigator.bluetooth.requestDevice({
      filters: [
        { services: [POLAR_SERVICE_UUID] },
        { namePrefix: 'Polar' }
      ],
      optionalServices: [POLAR_BATTERY_CHARACTERISTIC_UUID]
    });

    console.log('Dispositivo conectado:', device.name);
    
    device.addEventListener('gattserverdisconnected', onDisconnected);
    
    server = await device.gatt!.connect();
    console.log('Servidor GATT conectado');
    
    const service = await server.getPrimaryService(POLAR_SERVICE_UUID);
    hrCharacteristic = await service.getCharacteristic(POLAR_HR_CHARACTERISTIC_UUID);
    
    await hrCharacteristic.startNotifications();
    hrCharacteristic.addEventListener('characteristicvaluechanged', handleHRData);
    
    isConnected = true;
    return true;
    
  } catch (error) {
    console.error('Error conectando Polar H10:', error);
    isConnected = false;
    return false;
  }
}

function handleHRData(event: Event): void {
  // @ts-ignore
  const target = event.target as any;
  if (!target) return;
  const value = target.value;
  const data = parseHRData(value);
  
  if (data.bpm) {
    currentBPM = data.bpm;
    bpmHistory.push({
      bpm: data.bpm,
      timestamp: Date.now()
    });
    
    // Keep only last 60 seconds
    const oneMinuteAgo = Date.now() - 60000;
    bpmHistory = bpmHistory.filter(record => record.timestamp > oneMinuteAgo);
  }
  
  if (data.rrIntervals && data.rrIntervals.length > 0) {
    currentRR = data.rrIntervals;
    rrHistory.push(...data.rrIntervals.map(rr => ({
      rr,
      timestamp: Date.now()
    })));
    
    // Keep only last 5 minutes
    const fiveMinutesAgo = Date.now() - 300000;
    rrHistory = rrHistory.filter(record => record.timestamp > fiveMinutesAgo);
  }
}

function parseHRData(value: DataView): { bpm: number | null; rrIntervals: number[] } {
  const flags = value.getUint8(0);
  const hrFormat = flags & 0x01;
  
  let bpm: number | null = null;
  const rrIntervals: number[] = [];
  
  if (hrFormat === 0) {
    // UINT8 format
    bpm = value.getUint8(1);
  } else {
    // UINT16 format
    bpm = value.getUint16(1, true);
  }
  
  // Check for RR intervals
  const rrFlag = flags & 0x10;
  if (rrFlag) {
    const offset = hrFormat === 0 ? 2 : 3;
    const rrCount = (value.byteLength - offset) / 2;
    
    for (let i = 0; i < rrCount; i++) {
      const rr = value.getUint16(offset + (i * 2), true);
      rrIntervals.push(rr / 1024.0 * 1000); // Convert to milliseconds
    }
  }
  
  return { bpm, rrIntervals };
}

function onDisconnected(_event: Event): void {
  console.log('Dispositivo desconectado');
  isConnected = false;
  
  if (hrCharacteristic) {
    hrCharacteristic.stopNotifications();
  }
  
  // Try to reconnect if needed
  if (device) {
    reconnect();
  }
}

async function reconnect(): Promise<void> {
  try {
    if (device && !device.gatt!.connected) {
      await device.gatt!.connect();
      const service = await server!.getPrimaryService(POLAR_SERVICE_UUID);
      hrCharacteristic = await service.getCharacteristic(POLAR_HR_CHARACTERISTIC_UUID);
      await hrCharacteristic.startNotifications();
      isConnected = true;
    }
  } catch (error) {
    console.error('Error reconectando:', error);
  }
}

export function getCurrentBPM(): number {
  return currentBPM;
}

export function getCurrentRR(): number[] {
  return currentRR;
}

export function getBPMHistory(): BPMRecord[] {
  return bpmHistory;
}

export function getRRHistory(): RRRecord[] {
  return rrHistory;
}

export function getIsConnected(): boolean {
  return isConnected;
}

export async function disconnect(): Promise<void> {
  if (hrCharacteristic) {
    await hrCharacteristic.stopNotifications();
  }
  
  if (device && device.gatt!.connected) {
    device.gatt!.disconnect();
  }
  
  isConnected = false;
  device = null;
  server = null;
  hrCharacteristic = null;
}

