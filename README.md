# Sorting Quest

Proyecto mínimo: **solo** lo necesario para ejecutar el juego en local, construir producción y desplegar en Firebase. Las pruebas cubren la lógica de ordenamiento (`src/utils/__tests__`).

## Estructura

| Ruta | Contenido |
|------|-----------|
| `public/assets/sounds` | Audio del juego |
| `public/images/badges` | Insignias por nivel |
| `public/storytelling` | Imágenes del modo historia (1–8) |
| `public/tutorial-images` | Capturas para tutoriales en modo historia |
| `src/vite-env.d.ts` | Tipos de Vite (`import.meta`, assets) |
| `src/main.tsx` | Entrada de la aplicación (Vite) |
| `src/App.tsx` | Orquestación: `useAppSession` + `AppScreenRouter` |
| `src/app/` | Estado de sesión (`useAppSession.ts`), tipos de sesión (`session.types.ts`), enrutado por pantalla (`AppScreenRouter.tsx`) |
| `src/components/`, `src/config/`, `src/constants/`, `src/styles/`, `src/types/`, `src/utils/` | UI, Firebase, constantes, estilos, tipos de dominio, utilidades |
| `src/utils/__tests__/` | Pruebas unitarias (Vitest) |

## Comandos

- `npm run dev` — desarrollo (Vite)
- `npm run build` — producción (`dist/`)
- `npm test` — pruebas de algoritmos de ordenamiento

Firebase: `firebase.json`, `firestore.rules`, `.firebaserc`.
