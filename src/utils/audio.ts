
const AUDIO_PATH = '/assets/sounds/';

export enum Sounds {
  CORRECT = 'Correcto',
  INCORRECT = 'Incorrecto',
  SELECT_BUTTON = 'seleccion_boton',
  LOADING_BAR = 'barra_cargando',
  CLICK_BALL = 'Click_bola_juego',
  WINNER = 'Ganador_juego',
  LOSER = 'Perdiste_juego',
  PAUSE = 'Pause'
}

export enum Music {
  AMBIENT_CALM = 'space_ambient_cinematic_mermar_tension',
  TENSION = 'space-musica_subir_tension',
  GAME = 'musica_mantener_juego_sin_add',
  // Nuevas músicas para flow state dinámico
  BORED_ENERGETIC = 'musica_mantener_juego_sin_add', // Música animada para cuando está aburrido (usando la existente por ahora)
  FLOW_BALANCED = 'musica_mantener_juego_sin_add', // Música intermedia para flow state (usando la existente por ahora)
  STRESSED_RELAXING = 'space_ambient_cinematic_mermar_tension' // Música relajante para cuando está estresado (usando la existente por ahora)
}

const audioCache: Record<string, HTMLAudioElement> = {};
let currentMusic: HTMLAudioElement | null = null;
let musicVolume = 0.3;
let sfxVolume = 0.7;

export function initAudio(): void {
  // Preload critical sounds
  preloadAudio(Sounds.CORRECT);
  preloadAudio(Sounds.INCORRECT);
  preloadAudio(Sounds.SELECT_BUTTON);
  preloadAudio(Sounds.LOADING_BAR);
  
  // Allow user interaction to unlock audio
  const unlockAudio = () => {
    const audio = new Audio();
    audio.play().catch(() => {
      // Ignore errors, just want to unlock
    });
    
    document.removeEventListener('click', unlockAudio);
    document.removeEventListener('touchstart', unlockAudio);
  };
  
  document.addEventListener('click', unlockAudio, { once: true });
  document.addEventListener('touchstart', unlockAudio, { once: true });
}

function preloadAudio(filename: string): void {
  const audio = new Audio(`${AUDIO_PATH}${filename}.mp3`);
  audio.preload = 'auto';
  audio.volume = sfxVolume;
  audioCache[filename] = audio;
}

export function playSound(sound: Sounds): void {
  const audio = audioCache[sound];
  if (audio) {
    audio.currentTime = 0;
    audio.volume = sfxVolume;
    audio.play().catch(err => {
      console.warn('Error playing sound:', err);
    });
  } else {
    // Fallback: create new audio if not cached
    const fallbackAudio = new Audio(`${AUDIO_PATH}${sound}.mp3`);
    fallbackAudio.volume = sfxVolume;
    fallbackAudio.play().catch(err => {
      console.warn('Error playing sound:', err);
    });
  }
}

export function playMusic(music: Music, loop: boolean = false): void {
  stopMusic();
  
  const audio = new Audio(`${AUDIO_PATH}${music}.mp3`);
  audio.loop = loop;
  audio.volume = musicVolume;
  
  audio.play().catch(err => {
    console.warn('Error playing music:', err);
  });
  
  currentMusic = audio;
}

export function stopMusic(): void {
  if (currentMusic) {
    currentMusic.pause();
    currentMusic.currentTime = 0;
    currentMusic = null;
  }
}

export function setMusicVolume(volume: number): void {
  musicVolume = Math.max(0, Math.min(1, volume));
  if (currentMusic) {
    currentMusic.volume = musicVolume;
  }
}

export function setSFXVolume(volume: number): void {
  sfxVolume = Math.max(0, Math.min(1, volume));
  Object.values(audioCache).forEach(audio => {
    audio.volume = sfxVolume;
  });
}

let lastMusicState: string | null = null;

export function playMusicByState(state: 'bored' | 'flow' | 'stressed'): void {
  // Evitar cambiar música si el estado no cambió
  if (lastMusicState === state) {
    return;
  }
  
  lastMusicState = state;
  
  switch (state) {
    case 'bored':
      // Música animada para subir el ánimo cuando está aburrido
      playMusic(Music.BORED_ENERGETIC, true);
      console.log('🎵 Cambiando música: Animada (Aburrido)');
      break;
    case 'flow':
      // Música intermedia para mantener el flow
      playMusic(Music.FLOW_BALANCED, true);
      console.log('🎵 Cambiando música: Balanceada (Flow)');
      break;
    case 'stressed':
      // Música relajante para reducir el estrés
      playMusic(Music.STRESSED_RELAXING, true);
      console.log('🎵 Cambiando música: Relajante (Estresado)');
      break;
  }
}

