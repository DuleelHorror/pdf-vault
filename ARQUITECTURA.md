# PDF Chulo - Arquitectura Tecnica

## Resumen

PDF Chulo es una aplicacion de escritorio construida con React + TypeScript + Vite + Electron. En modo Electron almacena los PDFs como archivos reales en disco. En modo navegador usa IndexedDB como fallback.

---

## Stack

| Tecnologia | Version | Uso |
|---|---|---|
| React | 19.x | UI, componentes, estado |
| TypeScript | 5.9 | Tipado estatico |
| Vite | 8.x | Bundler y dev server |
| Electron | 35.x | Contenedor de escritorio |
| pdfjs-dist | 4.8 | Renderizado de PDFs y extraccion de texto |
| pdf-lib | 1.17 | Modificacion de PDFs (reemplazo de texto) |
| idb | 8.x | Wrapper sobre IndexedDB (fallback navegador) |
| react-dropzone | 15.x | Drag & drop de archivos |
| react-hot-toast | 2.6 | Notificaciones toast |
| lucide-react | 0.577 | Iconos SVG |
| electron-builder | 26.x | Empaquetado y generacion de instalador |
| concurrently | 9.x | Ejecucion paralela en desarrollo |

---

## Estructura de archivos

```
pdf-vault/
├── data/                          # Almacenamiento persistente (Electron)
│   ├── db.json                    # Metadatos JSON de todos los documentos
│   ├── pdfs/                      # Archivos PDF ({id}.pdf)
│   └── thumbs/                    # Miniaturas JPEG ({id}.jpg)
├── electron/
│   ├── main.js                    # Proceso principal: ventana, IPC, file I/O
│   ├── preload.js                 # contextBridge: expone API al renderer
│   └── wait-and-launch.js         # Espera a Vite y lanza Electron (dev)
├── src/
│   ├── main.tsx                   # Entry point React
│   ├── App.tsx                    # Layout principal, grid, lista, filtros, tema
│   ├── App.css                    # Vacio (estilos en index.css)
│   ├── index.css                  # Todos los estilos (tema claro + noche)
│   ├── db.ts                      # Capa de datos unificada (Electron / IndexedDB)
│   ├── hooks/
│   │   └── usePdfStore.ts         # Hook central de estado y logica de negocio
│   ├── components/
│   │   ├── PdfViewer.tsx          # Visor de PDF con buscar/reemplazar
│   │   ├── Documentation.tsx      # Panel de documentacion integrada
│   │   ├── TagModal.tsx           # Modal para agregar etiquetas
│   │   └── RenameModal.tsx        # Modal para renombrar documentos
│   └── utils/
│       └── pdfTextReplace.ts      # Busqueda por posicion y reemplazo en PDFs
├── icon.ico                       # Icono de la aplicacion
├── index.html
├── vite.config.ts
├── package.json
└── tsconfig*.json
```

---

## Modelo de datos

Cada documento PDF se representa como un objeto `PdfDocument`:

```typescript
interface PdfDocument {
  id?: number;
  name: string;           // Nombre del documento (sin extension)
  file: ArrayBuffer;      // Contenido binario del PDF
  size: number;           // Tamano en bytes
  pages: number;          // Numero de paginas
  thumbnail?: string;     // Data URL (JPEG) de la primera pagina
  textContent?: string[]; // Texto extraido por pagina
  tags: string[];         // Etiquetas del usuario
  favorite: boolean;      // Marcado como favorito
  createdAt: Date;        // Fecha de subida
  lastOpenedAt?: Date;    // Ultima vez que se abrio
}
```

---

## Almacenamiento dual

### Modo Electron (archivos en disco)

La capa `db.ts` detecta `window.electronAPI` y enruta las operaciones via IPC:

```
Renderer (db.ts)
    │
    ▼ IPC invoke
Main process (main.js)
    ├── Lee/escribe data/db.json (metadatos)
    ├── Lee/escribe data/pdfs/{id}.pdf (archivos PDF)
    └── Lee/escribe data/thumbs/{id}.jpg (miniaturas)
```

- Los PDFs se guardan como archivos independientes, no dentro de una base de datos
- El PDF binario se transfiere como base64 entre renderer y main process
- Los archivos viajan con el repositorio — si se sube a git, los PDFs persisten
- Si se borra el PDF original del sistema, la copia en `data/` sigue intacta

### Modo navegador (fallback)

Si `window.electronAPI` no existe (app abierta en navegador sin Electron):

- Usa IndexedDB (`pdf-vault`, version 2)
- Object store: `documents` (keyPath: `id`, autoIncrement)
- Indices: `by-name`, `by-date`, `by-favorite`
- El PDF se almacena como ArrayBuffer directamente en IndexedDB

---

## Flujo de datos

### Subida de PDF

```
Usuario arrastra PDF
    │
    ▼
App.tsx (onDrop) ──► usePdfStore.upload()
                          │
                          ├── file.arrayBuffer()
                          ├── processPdf() ──► pdfjs-dist
                          │     ├── Genera thumbnail (canvas, scale 0.5)
                          │     └── Extrae texto de cada pagina
                          │
                          ├── addDocument() ──► Electron IPC o IndexedDB
                          └── refresh()
```

### Busqueda de contenido

```
usePdfStore.searchContent()
    ├── getAllDocuments()
    ├── Para cada doc: busca query en textContent[]
    ├── Backfill: si no tiene texto, lo extrae con pdfjs
    └── Retorna resultados con snippets y numero de pagina
```

### Buscar y reemplazar (Ctrl+H)

```
PdfViewer ──► findTextPositions() (pdfjs-dist)
    │              ├── Concatena texto de TextItems por pagina
    │              ├── Busca coincidencias case-insensitive
    │              └── Calcula coordenadas con canvas offscreen
    ▼
replaceTextInPdf() (pdf-lib)
    ├── Dibuja rectangulos blancos sobre el texto original
    ├── Escribe texto de reemplazo (Helvetica, ajustando tamano)
    ├── Calcula baseline con ascent/descent para centrar
    └── Retorna PDF modificado ──► se guarda via db.ts
```

---

## Proceso Electron

### main.js

- Crea BrowserWindow (1200x800, icono personalizado)
- En dev: carga `http://localhost:5173`
- En produccion: carga `dist/index.html`
- Registra handlers IPC para CRUD de documentos
- Crea directorios `data/` al iniciar si no existen

### preload.js

- Usa `contextBridge` para exponer `window.electronAPI`
- Metodos: `getAllDocuments`, `getDocument`, `addDocument`, `updateDocument`, `deleteDocument`
- Flag `isElectron: true` para deteccion

### wait-and-launch.js (solo dev)

- Hace polling HTTP a `localhost:5173` cada segundo
- Cuando Vite responde, lanza `electron .` como proceso hijo
- Maneja rutas con espacios correctamente

---

## Componentes principales

### App.tsx

- Layout completo: header, busqueda, stats, toolbar, grid/lista
- Drag & drop global con `react-dropzone` (noClick)
- Dos modos de busqueda: por nombre o por contenido
- Filtros: favoritos, etiqueta seleccionada
- Ordenamiento: recientes, nombre, tamano
- Vista: grid o lista
- Toggle modo claro / noche (persiste en localStorage)
- Toasts adaptativos al tema

### usePdfStore.ts

- Hook custom que centraliza estado y logica de negocio
- CRUD contra la capa `db.ts` (Electron o IndexedDB)
- Busqueda full-text con debounce (300ms)
- Filtrado y ordenamiento reactivos
- Exporta `extractTextFromPdf` y `processPdf` como utilidades

### PdfViewer.tsx

- Renderiza paginas en `<canvas>` con pdfjs-dist
- Segundo canvas superpuesto para highlights (pointer-events: none)
- Zoom: 40% a 300%
- Buscar/Reemplazar: Ctrl+H, debounce 400ms
- Coordenadas: convierte PDF (origen abajo-izquierda) a canvas (arriba-izquierda)
- Al reemplazar: regenera thumbnail y texto, actualiza storage, recarga PDF

### pdfTextReplace.ts

- `findTextPositions()`: usa canvas offscreen para medir anchos de substrings con la fuente real
- `replaceTextInPdf()`: pdf-lib con Helvetica, ajuste de fontSize si el reemplazo es mas ancho, centrado vertical con ascent/descent
- Siempre hace `.slice(0)` del ArrayBuffer para evitar detached buffer errors

---

## Tema visual

Dos modos, controlados por `data-theme` en `<html>`:

### Modo claro (por defecto)

- Fondo: `#fef9f3` (crema calido)
- Tarjetas: `#ffffff`
- Acentos: naranja `#ff6b35`, morado `#7c3aed`, cyan `#06b6d4`
- Fuente: Nunito (Google Fonts)
- Bordes redondeados: 20px / 12px
- Botones: pill shape (border-radius 50px)
- Cards con gradiente animado en hover

### Modo noche

- Fondo: `#0f0f17`
- Tarjetas: `#1e1e2e`
- Acentos: mismos pero mas claros (#ff8c5a, #a78bfa, #22d3ee)
- Activado con `[data-theme="dark"]` en CSS

---

## Comandos

```bash
npm run dev              # Solo web (navegador)
npm run electron:dev     # Electron + Vite con hot reload
npm run electron:build   # Genera instalador Windows (.exe)
npm run build            # Build web de produccion
npm run lint             # ESLint
npm run preview          # Preview del build web
```

---

## Empaquetado

Configurado con electron-builder en package.json:

- **appId:** `com.pdfchulo.app`
- **productName:** `PDF Chulo`
- **Target:** NSIS (instalador Windows)
- **Icono:** `icon.ico`
- **Salida:** carpeta `release/`
- Compatible con Windows 10 y 11
