import * as Tone from 'tone';

let soundEnabled = true;
let audioContextStarted = false;

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
}

async function ensureAudioContext(): Promise<void> {
  if (!audioContextStarted && Tone.context.state !== 'running') {
    await Tone.start();
    audioContextStarted = true;
  }
}

export async function playClick(): Promise<void> {
  if (!soundEnabled) return;
  await ensureAudioContext();
  
  const synth = new Tone.Synth().toDestination();
  synth.triggerAttackRelease('C4', '8n');
}

export async function playSuccess(): Promise<void> {
  if (!soundEnabled) return;
  await ensureAudioContext();
  
  // Sonido de éxito más alegre y satisfactorio
  const synth = new Tone.PolySynth(Tone.Synth).toDestination();
  synth.triggerAttackRelease(['C5', 'E5', 'G5'], '8n');
  // Agregar un segundo acorde para más satisfacción
  setTimeout(() => {
    synth.triggerAttackRelease(['C6'], '16n');
  }, 100);
}

export async function playError(): Promise<void> {
  if (!soundEnabled) return;
  await ensureAudioContext();
  
  // Sonido de error más distintivo y desagradable
  const synth = new Tone.Synth({
    oscillator: { type: 'sawtooth' },
    envelope: { attack: 0.01, decay: 0.3, sustain: 0, release: 0.2 }
  }).toDestination();
  // Nota baja y disonante
  synth.triggerAttackRelease('C2', '16n');
  // Agregar un segundo sonido para más énfasis
  setTimeout(() => {
    synth.triggerAttackRelease('C#2', '16n');
  }, 50);
}

export async function playComplete(): Promise<void> {
  if (!soundEnabled) return;
  await ensureAudioContext();
  
  const synth = new Tone.PolySynth(Tone.Synth).toDestination();
  synth.triggerAttackRelease(['C4', 'E4', 'G4', 'C5'], '1n');
}

export async function playSwap(): Promise<void> {
  if (!soundEnabled) return;
  await ensureAudioContext();
  
  const synth = new Tone.Synth().toDestination();
  synth.triggerAttackRelease('D4', '16n');
}

export async function playBubble(): Promise<void> {
  if (!soundEnabled) return;
  await ensureAudioContext();
  
  const synth = new Tone.Synth().toDestination();
  synth.triggerAttackRelease('F4', '32n');
}

export async function playCardFlip(): Promise<void> {
  if (!soundEnabled) return;
  await ensureAudioContext();
  
  const synth = new Tone.Synth().toDestination();
  synth.triggerAttackRelease('A4', '16n');
}

export async function playTreasureOpen(): Promise<void> {
  if (!soundEnabled) return;
  await ensureAudioContext();
  
  const synth = new Tone.Synth().toDestination();
  synth.triggerAttackRelease('E5', '16n');
}

export async function playBattleMove(): Promise<void> {
  if (!soundEnabled) return;
  await ensureAudioContext();
  
  const synth = new Tone.Synth().toDestination();
  synth.triggerAttackRelease('G3', '16n');
}

export async function playMerge(): Promise<void> {
  if (!soundEnabled) return;
  await ensureAudioContext();
  
  const synth = new Tone.PolySynth(Tone.Synth).toDestination();
  synth.triggerAttackRelease(['C4', 'E4'], '8n');
}

export async function playSpaceJump(): Promise<void> {
  if (!soundEnabled) return;
  await ensureAudioContext();
  
  const synth = new Tone.Synth().toDestination();
  synth.triggerAttackRelease('B4', '16n');
}

export async function playTick(): Promise<void> {
  if (!soundEnabled) return;
  await ensureAudioContext();
  
  const synth = new Tone.Synth().toDestination();
  synth.triggerAttackRelease('C5', '32n');
}

