# PDF Chulo

Aplicacion de escritorio para guardar, organizar y editar tus archivos PDF. Construida con React + TypeScript + Vite + Electron.

Los PDFs se almacenan como archivos reales dentro de la carpeta `data/` del proyecto, asi que viajan con el repositorio y nunca se pierden.

---

## Requisitos

- Node.js 18 o superior
- npm 9 o superior
- Windows 10 / 11

---

## Instalacion

```bash
cd pdf-vault
npm install
```

---

## Como usar

### Opcion 1: Acceso directo (recomendado)

Doble clic en **`PDF Chulo.lnk`** en la carpeta raiz (`C:\nueva app`). Abre la app directamente sin ventana de CMD.

### Opcion 2: Desde terminal

```bash
cd pdf-vault
npm run electron:dev
```

### Opcion 3: Navegador (sin Electron)

```bash
cd pdf-vault
npm run dev
```

Abre `http://localhost:5173`. En este modo los PDFs se guardan en IndexedDB del navegador (no en archivos).

---

## Scripts disponibles

| Script | Descripcion |
|---|---|
| `npm run dev` | Servidor de desarrollo (solo navegador) |
| `npm run electron:dev` | Vite + Electron con hot reload |
| `npm run electron:build` | Genera instalador .exe en `release/` |
| `npm run build` | Build de produccion (solo web) |
| `npm run lint` | ESLint |
| `npm run preview` | Preview del build web |

---

## Generar instalador (.exe)

```bash
cd pdf-vault
npm run electron:build
```

El instalador NSIS se genera en la carpeta `release/`. Funciona en Windows 10 y 11.

---

## Funcionalidades

- Subir PDFs arrastrando o con boton
- Vista en cuadricula o lista con miniaturas
- Buscar por nombre o dentro del contenido de los PDFs
- Buscar y reemplazar texto dentro de un PDF (Ctrl+H)
- Etiquetas y favoritos
- Renombrar y eliminar documentos
- Modo claro / modo noche (toggle en el header)
- Almacenamiento en archivos locales (Electron) o IndexedDB (navegador)
- Documentacion integrada (boton "Docs")

---

## Estructura del proyecto

```
nueva app/
├── PDF Chulo.lnk              # Acceso directo
├── iniciar.vbs                # Launcher silencioso (sin CMD)
└── pdf-vault/
    ├── data/                  # Almacenamiento persistente
    │   ├── db.json            # Metadatos de documentos
    │   ├── pdfs/              # Archivos PDF originales
    │   └── thumbs/            # Miniaturas JPEG
    ├── electron/
    │   ├── main.js            # Proceso principal Electron
    │   ├── preload.js         # Bridge renderer <-> main
    │   └── wait-and-launch.js # Script de arranque dev
    ├── src/
    │   ├── App.tsx            # Componente principal
    │   ├── db.ts              # Capa de datos (Electron/IndexedDB)
    │   ├── index.css          # Estilos (tema claro + noche)
    │   ├── main.tsx           # Entry point React
    │   ├── components/
    │   │   ├── PdfViewer.tsx  # Visor con buscar/reemplazar
    │   │   ├── Documentation.tsx
    │   │   ├── TagModal.tsx
    │   │   └── RenameModal.tsx
    │   ├── hooks/
    │   │   └── usePdfStore.ts # Estado central
    │   └── utils/
    │       └── pdfTextReplace.ts # Busqueda y reemplazo en PDF
    ├── icon.ico               # Icono de la app
    ├── package.json
    ├── vite.config.ts
    └── tsconfig*.json
```

---

## Stack tecnologico

| Tecnologia | Uso |
|---|---|
| React 19 | UI y componentes |
| TypeScript 5.9 | Tipado estatico |
| Vite 8 | Bundler y dev server |
| Electron 35 | App de escritorio |
| pdfjs-dist | Renderizado y extraccion de texto |
| pdf-lib | Modificacion de PDFs |
| idb | IndexedDB (fallback navegador) |
| react-dropzone | Drag & drop |
| react-hot-toast | Notificaciones |
| lucide-react | Iconos |

---

## Licencia

Proyecto privado.
