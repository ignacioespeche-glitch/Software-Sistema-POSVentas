export type GemiSoundType = 'venta' | 'tarea' | 'superadmin_peticion';

const MUTE_STORAGE_KEY = 'gemi_sonidos_silenciados';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function estaSilenciado(): boolean {
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setSilenciado(silenciar: boolean): void {
  try {
    localStorage.setItem(MUTE_STORAGE_KEY, silenciar ? 'true' : 'false');
  } catch {
    // Ignorar errores de storage
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine',
  endFreq?: number
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playGemiSound(tipo: GemiSoundType): void {
  if (estaSilenciado()) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (tipo === 'venta') {
      // Monedita / caja exitosa
      playTone(ctx, 1318.5, 0, 0.09, 0.14, 'triangle', 1567.98);
      playTone(ctx, 1975.53, 0.075, 0.22, 0.12, 'sine', 2093.0);
    } else if (tipo === 'tarea') {
      // Notificación suave estilo mensajería para tareas
      playTone(ctx, 783.99, 0, 0.11, 0.13, 'sine');
      playTone(ctx, 1046.5, 0.13, 0.18, 0.13, 'sine');
    } else if (tipo === 'superadmin_peticion') {
      // Aviso claro para peticiones / mensajes de clientes en SuperAdmin
      playTone(ctx, 587.33, 0, 0.12, 0.14, 'triangle');
      playTone(ctx, 880.0, 0.13, 0.14, 0.14, 'triangle');
      playTone(ctx, 1174.66, 0.27, 0.22, 0.12, 'sine');
    }
  } catch {
    // Nunca romper el flujo principal si el navegador bloquea el audio
  }
}