# Procedimiento de compilación — Sorting Quest (una hoja)

**Objetivo:** obtener una carpeta `dist/` lista para publicar (hosting estático) o verificar que el proyecto compila sin errores.

---

## 1. Requisitos previos

| Requisito | Detalle |
|-----------|---------|
| Node.js | Versión **18 o superior** (recomendado **20 LTS**). Comprobar: `node -v` |
| npm | Incluido con Node. Comprobar: `npm -v` |
| Git (opcional) | Solo si se clona el repositorio; el ZIP no lo necesita |
| Espacio en disco | ~500 MB libres tras `npm install` (node_modules) |

---

## 2. Obtener el código fuente

**A) Clonar:** `git clone https://github.com/jchantre-jpg/Sorting-Quest-.git` → entrar con `cd Sorting-Quest-` (o el nombre de la carpeta que muestre Git).

**B) ZIP:** en GitHub → **Code → Download ZIP** → descomprimir → abrir terminal en la carpeta que contiene **`package.json`** (puede llamarse `Sorting-Quest-main`).

---

## 3. Instalación de dependencias

En la raíz del proyecto (donde está `package.json`):

```bash
npm install
```

**Qué hace:** descarga librerías (`node_modules/`) según `package-lock.json`. **Debe completarse sin error** antes de compilar o ejecutar el juego.

---

## 4. Verificación previa (recomendada)

```bash
npm test
```

**Qué hace:** ejecuta pruebas unitarias (algoritmos de ordenamiento). Si fallan, conviene corregir antes de dar por buena la compilación.

---

## 5. Compilación (build de producción)

```bash
npm run build
```

**Qué hace:** Vite empaqueta React + TypeScript + assets → genera la carpeta **`dist/`** (HTML, JS, CSS, imágenes y sonidos optimizados).

**Éxito:** mensaje tipo `built in …s` y sin errores en rojo. **Salida:** carpeta `dist/` en la raíz del proyecto.

---

## 6. Probar la compilación en local (opcional)

```bash
npm run preview
```

Abre un servidor local que sirve **`dist/`** (como en producción). La URL aparece en consola (p. ej. `http://localhost:4173/`).

---

## 7. Modo desarrollo (no es “compilación final”)

```bash
npm run dev
```

Sirve el código en caliente para programar; **no sustituye** al `npm run build` para entregar un paquete desplegable.

---

## 8. Despliegue (referencia breve)

Los archivos **`dist/`** pueden subirse a **Firebase Hosting** u otro hosting estático. La configuración del proyecto está en `firebase.json` y `.firebaserc`; el despliegue con CLI suele ser `firebase deploy` (requiere cuenta Firebase y CLI instalada). No forma parte del build en sí.

---

## 9. Incidencias frecuentes

| Síntoma | Acción |
|---------|--------|
| `npm` no reconoce el comando | Instalar Node LTS y reiniciar la terminal. |
| Error al instalar / EPERM en Windows | Cerrar editores que usen `node_modules`, antivirus, o ejecutar terminal como administrador si aplica. |
| Puerto ocupado en `dev` / `preview` | Usar la URL que indica Vite (elige otro puerto automáticamente). |
| Build falla | Leer el mensaje completo; comprobar Node ≥18 y volver a `npm install`. |

---

**Resumen en una línea:** `npm install` → `npm test` (opcional) → `npm run build` → usar carpeta **`dist/`** o `npm run preview` para probarla.
