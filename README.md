# Sorting Quest

[![CI](https://github.com/jchantre-jpg/Sorting-Quest-/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/jchantre-jpg/Sorting-Quest-/actions/workflows/ci.yml)

Juego web educativo sobre **algoritmos de ordenamiento** (React + TypeScript + Vite). Incluye modo normal, modo con ajuste dinámico de dificultad (ADD), calibración, panel docente y despliegue pensado para **Firebase**.

**Repositorio:** [github.com/jchantre-jpg/Sorting-Quest-](https://github.com/jchantre-jpg/Sorting-Quest-)

---

## Cómo obtener el proyecto

### Opción A — Clonar (recomendado)

```bash
git clone https://github.com/jchantre-jpg/Sorting-Quest-.git
cd Sorting-Quest-
npm install
npm run dev
```

Ventaja: recibes actualizaciones con `git pull`.

### Opción B — Descargar ZIP

1. En GitHub: **Code → Download ZIP**.
2. Descomprime la carpeta (suele llamarse `Sorting-Quest-main`).
3. Abre una terminal **dentro de esa carpeta** (la que contiene `package.json`).
4. Ejecuta:

```bash
npm install
npm run dev
```

> **Importante:** hace falta [Node.js](https://nodejs.org/) **18 o superior** y npm (viene con Node). Sin `npm install` el juego no arranca.

Si usas [nvm](https://github.com/nvm-sh/nvm): en la carpeta del proyecto ejecuta `nvm use` (lee el archivo `.nvmrc`, Node 20).

---

## Scripts disponibles

| Comando | Descripción |
|--------|-------------|
| `npm run dev` | Servidor de desarrollo (Vite). Abre la URL que muestra la consola (por ejemplo `http://localhost:5173/`). |
| `npm run build` | Genera la carpeta `dist/` lista para producción. |
| `npm run preview` | Sirve localmente el contenido de `dist/` (útil tras un build). |
| `npm test` | Ejecuta las pruebas unitarias (algoritmos de ordenamiento). |
| `npm run test:watch` | Pruebas en modo observación durante el desarrollo. |

**Compilación / build detallado (una hoja):** ver [COMPILACION.md](COMPILACION.md).

---

## Estructura del código

| Ruta | Contenido |
|------|-----------|
| `public/assets/sounds` | Audio del juego |
| `public/images/badges` | Insignias por nivel |
| `public/storytelling` | Imágenes del modo historia (`1.jpg` … `8.jpg`) |
| `public/tutorial-images` | Capturas opcionales para tutoriales en modo historia (si faltan, algunos tutoriales pueden no mostrar imagen) |
| `src/main.tsx` | Entrada de la aplicación (Vite) |
| `src/App.tsx` | Orquestación: sesión + enrutado de pantallas |
| `src/app/` | `useAppSession`, `AppScreenRouter`, tipos de sesión |
| `src/components/` | Pantallas, niveles, juego, panel docente |
| `src/config/` | Configuración de Firebase (cliente) |
| `src/constants/` | Textos de algoritmos, banco de preguntas |
| `src/styles/` | Estilos globales del juego |
| `src/types/` | Tipos TypeScript compartidos |
| `src/utils/` | Lógica, audio, almacenamiento local, Firebase, pruebas en `__tests__/` |

---

## Firebase (opcional en local)

El juego puede usar **Firestore** y **Hosting** según la configuración en:

- `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `.firebaserc`
- `src/config/firebase.ts`

Para desplegar hace falta la [CLI de Firebase](https://firebase.google.com/docs/cli) y una cuenta con el proyecto configurado. **Para solo probar en tu PC** suele bastar `npm run dev` sin configurar nada extra.

---

## Solución de problemas

| Problema | Qué hacer |
|----------|-----------|
| `npm` no reconocido | Instala Node.js LTS y reinicia la terminal. |
| Puerto en uso | Vite elige otro puerto automáticamente; mira la URL en la consola. |
| Errores tras clonar | Borra `node_modules` y vuelve a ejecutar `npm install`. |
| Build falla | Usa Node 18+ y ejecuta `npm test` y `npm run build` para ver el mensaje concreto. |

---

## Licencia

Ver [LICENSE](LICENSE) (MIT).
