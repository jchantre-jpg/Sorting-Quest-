/**
 * Insignias en `public/images/badges/` (nombres con espacios).
 * Usar siempre estas funciones para codificar la URL (espacios → %20) y respetar `base` de Vite.
 */
const base = import.meta.env.BASE_URL || '/';

function joinPublic(pathFromPublic: string): string {
  const p = pathFromPublic.startsWith('/') ? pathFromPublic.slice(1) : pathFromPublic;
  const prefix = base.endsWith('/') ? base : `${base}/`;
  return encodeURI(`${prefix}${p}`);
}

/** Insignia al completar un nivel (ej. Nivel 1.png … Nivel 6.png). */
export function urlBadgeNivel(level: number): string {
  return joinPublic(`images/badges/Nivel ${level}.png`);
}

/** Insignia final al completar los 6 niveles. */
export function urlBadgeMaestro(): string {
  return joinPublic('images/badges/Maestro del ordenamiento.png');
}
