import { useState, useMemo, useRef, useEffect } from 'react';
import { X, Search, BookOpen, Code2, Users, ChevronRight } from 'lucide-react';

interface Section {
  id: string;
  title: string;
  content: string;
  subsections?: { id: string; title: string; content: string }[];
}

const userSections: Section[] = [
  {
    id: 'que-es',
    title: 'Que es PDF Chulo?',
    content:
      'PDF Chulo es una aplicacion para guardar, organizar y consultar tus archivos PDF directamente en tu navegador web. No necesitas instalar nada en tu computadora ni crear una cuenta. Tus archivos se guardan dentro del navegador y nunca salen de tu equipo.',
  },
  {
    id: 'como-empezar',
    title: 'Como empezar',
    content:
      'Abre la aplicacion en tu navegador y sube tu primer PDF de una de estas formas:\n\n• Arrastra y suelta un archivo PDF sobre la ventana\n• Haz clic en el boton "Subir PDF" en la esquina superior derecha\n\nLa aplicacion acepta unicamente archivos PDF. Puedes subir varios a la vez.',
  },
  {
    id: 'buscar',
    title: 'Buscar documentos',
    content:
      'Escribe en la barra de busqueda para encontrar documentos por nombre.\n\nSi necesitas buscar dentro del contenido de los PDFs (por ejemplo, una palabra que aparece en alguna pagina), haz clic en el icono de lupa con documento que esta al lado del buscador. Esto activa el modo de busqueda por contenido, que te muestra en que documento y en que pagina aparece lo que buscas.',
  },
  {
    id: 'visor',
    title: 'Ver un PDF',
    content:
      'Haz clic en cualquier documento para abrirlo. Dentro del visor puedes:',
    subsections: [
      {
        id: 'visor-navegar',
        title: 'Navegar paginas',
        content: 'Usa las flechas en la barra superior, o las teclas izquierda/derecha del teclado.',
      },
      {
        id: 'visor-zoom',
        title: 'Hacer zoom',
        content: 'Usa los botones + y -, o las teclas + y - del teclado. El rango va de 40% a 300%.',
      },
      {
        id: 'visor-descargar',
        title: 'Descargar',
        content: 'Haz clic en el icono de descarga para guardar una copia del PDF en tu computadora.',
      },
      {
        id: 'visor-cerrar',
        title: 'Cerrar',
        content: 'Haz clic en la X o presiona la tecla Escape.',
      },
    ],
  },
  {
    id: 'buscar-reemplazar',
    title: 'Buscar y reemplazar texto',
    content:
      'Dentro del visor de PDF, puedes buscar texto y reemplazarlo:\n\n1. Presiona Ctrl+H (o haz clic en el icono de lupa en la barra del visor)\n2. Escribe el texto que quieres buscar\n3. Las coincidencias se resaltan en amarillo, y la activa en naranja\n4. Usa las flechas arriba/abajo para navegar entre coincidencias\n5. Escribe el texto de reemplazo y haz clic en "Reemplazar" para cambiar solo la coincidencia actual, o "Reemplazar todo" para cambiar todas\n\nNota: El reemplazo modifica visualmente el PDF. El documento guardado se actualiza automaticamente.',
  },
  {
    id: 'organizar',
    title: 'Organizar tus documentos',
    content: 'Tienes varias herramientas para mantener tus PDFs organizados:',
    subsections: [
      {
        id: 'org-favoritos',
        title: 'Favoritos',
        content:
          'Haz clic en la estrella de cualquier documento para marcarlo como favorito. Luego puedes filtrar solo los favoritos usando el boton "Favoritos" en la barra de herramientas.',
      },
      {
        id: 'org-etiquetas',
        title: 'Etiquetas',
        content:
          'Las etiquetas te ayudan a organizar tus documentos por categorias (por ejemplo: "trabajo", "personal", "facturas").\n\n1. Haz clic en el icono de etiqueta de un documento\n2. Escribe el nombre de la etiqueta o selecciona una existente\n3. La etiqueta aparecera debajo del nombre del documento\n\nPara filtrar por etiqueta, haz clic en ella en la barra de herramientas.',
      },
      {
        id: 'org-renombrar',
        title: 'Renombrar',
        content: 'Haz clic en el icono de lapiz de un documento para cambiarle el nombre.',
      },
      {
        id: 'org-eliminar',
        title: 'Eliminar',
        content:
          'Haz clic en el icono de papelera para eliminar un documento. Te pedira confirmacion antes de borrarlo.',
      },
      {
        id: 'org-ordenar',
        title: 'Ordenar',
        content:
          'Usa el selector de la barra de herramientas para ordenar tus documentos por:\n• Recientes: los mas nuevos primero\n• Nombre: orden alfabetico\n• Tamano: los mas grandes primero',
      },
      {
        id: 'org-vista',
        title: 'Cambiar vista',
        content:
          'Usa los iconos de la barra de herramientas para alternar entre:\n• Vista de cuadricula: tarjetas grandes con vista previa\n• Vista de lista: filas compactas con info esencial',
      },
    ],
  },
  {
    id: 'atajos',
    title: 'Atajos de teclado',
    content:
      'Dentro del visor de PDF puedes usar estos atajos:\n\n• Flecha izquierda → Pagina anterior\n• Flecha derecha → Pagina siguiente\n• + (mas) → Acercar zoom\n• - (menos) → Alejar zoom\n• Ctrl+H → Abrir/cerrar buscar y reemplazar\n• Enter → Siguiente coincidencia\n• Shift+Enter → Coincidencia anterior\n• Escape → Cerrar panel o cerrar visor',
  },
  {
    id: 'faq',
    title: 'Preguntas frecuentes',
    content: '',
    subsections: [
      {
        id: 'faq-donde',
        title: 'Donde se guardan mis archivos?',
        content:
          'En el almacenamiento interno de tu navegador (IndexedDB). No se suben a ningun servidor ni se comparten con nadie.',
      },
      {
        id: 'faq-otro-nav',
        title: 'Puedo acceder desde otro navegador o dispositivo?',
        content:
          'No. Los archivos solo estan disponibles en el mismo navegador donde los subiste.',
      },
      {
        id: 'faq-limite',
        title: 'Hay un limite de archivos?',
        content:
          'No hay un limite fijo, pero depende del espacio disponible en tu navegador (generalmente varios GB).',
      },
      {
        id: 'faq-borrar',
        title: 'Que pasa si borro los datos del navegador?',
        content:
          'Se perderan todos los documentos guardados. Asegurate de descargar los que necesites antes de limpiar datos.',
      },
      {
        id: 'faq-formato',
        title: 'Puedo subir archivos que no son PDF?',
        content: 'No. La aplicacion solo acepta archivos con extension .pdf.',
      },
    ],
  },
];

const techSections: Section[] = [
  {
    id: 'tech-resumen',
    title: 'Resumen',
    content:
      'PDF Chulo es una aplicacion web SPA (Single Page Application) construida con React + TypeScript + Vite. Funciona 100% en el navegador, sin backend ni servidor. Los documentos se almacenan en IndexedDB.',
  },
  {
    id: 'tech-stack',
    title: 'Stack tecnologico',
    content:
      '• React 19.x → UI, componentes, estado\n• TypeScript 5.9 → Tipado estatico\n• Vite 8.x → Bundler y dev server\n• pdfjs-dist 4.8 → Renderizado de PDFs y extraccion de texto\n• pdf-lib 1.17 → Modificacion de PDFs (reemplazo de texto)\n• idb 8.x → Wrapper sobre IndexedDB\n• react-dropzone 15.x → Drag & drop de archivos\n• react-hot-toast 2.6 → Notificaciones toast\n• lucide-react 0.577 → Iconos SVG\n• framer-motion 12.x → Animaciones (disponible)',
  },
  {
    id: 'tech-estructura',
    title: 'Estructura de archivos',
    content:
      'pdf-vault/src/\n├── main.tsx → Entry point\n├── App.tsx → Componente principal (layout, grid, lista, filtros)\n├── index.css → Todos los estilos (tema oscuro)\n├── db.ts → Capa de datos (IndexedDB)\n├── hooks/usePdfStore.ts → Hook central de estado y logica\n├── components/PdfViewer.tsx → Visor de PDF con buscar/reemplazar\n├── components/TagModal.tsx → Modal para agregar etiquetas\n├── components/RenameModal.tsx → Modal para renombrar\n├── components/Documentation.tsx → Este panel de documentacion\n└── utils/pdfTextReplace.ts → Busqueda y reemplazo en PDFs',
  },
  {
    id: 'tech-modelo',
    title: 'Modelo de datos',
    content:
      'Cada documento se almacena como un objeto PdfDocument en IndexedDB:\n\n• id (number, auto) → Identificador unico\n• name (string) → Nombre del documento sin extension\n• file (ArrayBuffer) → Contenido binario del PDF\n• size (number) → Tamano en bytes\n• pages (number) → Numero de paginas\n• thumbnail (string?) → Data URL JPEG de la primera pagina\n• textContent (string[]?) → Texto extraido por pagina\n• tags (string[]) → Etiquetas del usuario\n• favorite (boolean) → Marcado como favorito\n• createdAt (Date) → Fecha de subida\n• lastOpenedAt (Date?) → Ultima apertura\n\nBase de datos: "pdf-vault" (IndexedDB v2)\nObject store: "documents" (keyPath: id, autoIncrement)\nIndices: by-name, by-date, by-favorite',
  },
  {
    id: 'tech-flujos',
    title: 'Flujos de datos',
    content: '',
    subsections: [
      {
        id: 'tech-flujo-upload',
        title: 'Subida de PDF',
        content:
          'Usuario sube PDF → App.tsx (onDrop) → usePdfStore.upload() → file.arrayBuffer() → processPdf() con pdfjs-dist → Genera thumbnail (canvas, scale 0.5) + Extrae texto de cada pagina → addDocument() guarda en IndexedDB → refresh() recarga la lista.',
      },
      {
        id: 'tech-flujo-search',
        title: 'Busqueda en contenido',
        content:
          'usePdfStore.searchContent() → getAllDocuments() desde IndexedDB → Para cada doc busca query en textContent[] → Backfill: si no tiene texto lo extrae con pdfjs → Retorna resultados con snippets y numero de pagina. Debounce de 300ms.',
      },
      {
        id: 'tech-flujo-replace',
        title: 'Buscar y reemplazar',
        content:
          'PdfViewer → findTextPositions() (pdfjs-dist): concatena texto de items, busca el query, mapea a coordenadas originales → replaceTextInPdf() (pdf-lib): dibuja rectangulos blancos sobre texto original + escribe reemplazo con Helvetica, ajustando tamano si es mas ancho → Se regenera thumbnail y texto → Se guarda en IndexedDB.',
      },
    ],
  },
  {
    id: 'tech-componentes',
    title: 'Componentes principales',
    content: '',
    subsections: [
      {
        id: 'tech-comp-app',
        title: 'App.tsx',
        content:
          'Layout completo: header, barra de busqueda, stats, toolbar, grid/lista. Drag & drop global con react-dropzone (noClick). Dos modos de busqueda: por nombre o por contenido. Filtros: favoritos, etiqueta. Ordenamiento: recientes, nombre, tamano. Vista: grid o lista.',
      },
      {
        id: 'tech-comp-store',
        title: 'usePdfStore.ts',
        content:
          'Hook custom que centraliza todo el estado. CRUD completo contra IndexedDB. Busqueda full-text con debounce (300ms). Filtrado y ordenamiento de documentos. Backfill automatico de texto para docs antiguos.',
      },
      {
        id: 'tech-comp-viewer',
        title: 'PdfViewer.tsx',
        content:
          'Renderiza paginas en canvas con pdfjs. Canvas superpuesto para highlights de busqueda. Zoom: 40% a 300% (pasos de 20%). Navegacion con flechas y teclado. Buscar/Reemplazar: Ctrl+H, debounce 400ms. Al reemplazar regenera thumbnail y texto, actualiza DB.',
      },
      {
        id: 'tech-comp-replace',
        title: 'pdfTextReplace.ts',
        content:
          'findTextPositions(): concatena texto de items de pdfjs, busca el query, mapea a coordenadas originales con rects.\nreplaceTextInPdf(): usa pdf-lib para dibujar rectangulo blanco + texto de reemplazo con fuente Helvetica, ajustando tamano si el reemplazo es mas ancho.',
      },
    ],
  },
  {
    id: 'tech-tema',
    title: 'Tema visual',
    content:
      'Tema oscuro con variables CSS:\n• Fondo primario: #0a0a0f\n• Fondo tarjetas: #1a1a2e\n• Acento: #6c5ce7 (purpura)\n• Fuente: Inter (Google Fonts)\n• Border radius: 16px (general), 10px (pequeno)',
  },
  {
    id: 'tech-comandos',
    title: 'Comandos',
    content:
      '• npm run dev → Servidor de desarrollo\n• npm run build → Build de produccion (tsc + vite)\n• npm run preview → Preview del build\n• npm run lint → ESLint',
  },
];

function highlightMatch(text: string, query: string): (string | { hl: string })[] {
  if (!query) return [text];
  const parts: (string | { hl: string })[] = [];
  const lower = text.toLowerCase();
  const qLower = query.toLowerCase();
  let last = 0;
  let from = 0;
  while (true) {
    const idx = lower.indexOf(qLower, from);
    if (idx === -1) break;
    if (idx > last) parts.push(text.slice(last, idx));
    parts.push({ hl: text.slice(idx, idx + query.length) });
    last = idx + query.length;
    from = idx + 1;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function renderText(text: string, query: string) {
  const parts = highlightMatch(text, query);
  return parts.map((p, i) =>
    typeof p === 'string' ? (
      <span key={i}>{p}</span>
    ) : (
      <mark key={i} className="doc-highlight">{p.hl}</mark>
    )
  );
}

function sectionMatches(section: Section, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  if (section.title.toLowerCase().includes(q)) return true;
  if (section.content.toLowerCase().includes(q)) return true;
  if (section.subsections?.some(
    s => s.title.toLowerCase().includes(q) || s.content.toLowerCase().includes(q)
  )) return true;
  return false;
}

function renderContent(content: string, query: string) {
  const lines = content.split('\n');
  return lines.map((line, i) => {
    const trimmed = line.trimStart();
    const isNumbered = /^\d+\.\s/.test(trimmed);
    const isBullet = trimmed.startsWith('•');

    if (isNumbered || isBullet) {
      return (
        <div key={i} className="doc-list-item">
          {renderText(line, query)}
        </div>
      );
    }
    if (line.trim() === '') return <div key={i} className="doc-spacer" />;
    return (
      <p key={i} className="doc-paragraph">
        {renderText(line, query)}
      </p>
    );
  });
}

interface Props {
  onClose: () => void;
}

type Tab = 'user' | 'tech';

export function Documentation({ onClose }: Props) {
  const [tab, setTab] = useState<Tab>('user');
  const [query, setQuery] = useState('');
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const sections = tab === 'user' ? userSections : techSections;

  const filtered = useMemo(
    () => sections.filter(s => sectionMatches(s, query)),
    [sections, query]
  );

  const matchCount = useMemo(() => {
    if (!query) return 0;
    const q = query.toLowerCase();
    let count = 0;
    for (const s of filtered) {
      const all = s.title + ' ' + s.content + ' ' +
        (s.subsections?.map(sub => sub.title + ' ' + sub.content).join(' ') || '');
      let from = 0;
      const lower = all.toLowerCase();
      while (true) {
        const idx = lower.indexOf(q, from);
        if (idx === -1) break;
        count++;
        from = idx + 1;
      }
    }
    return count;
  }, [filtered, query]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const el = window.document.getElementById(`doc-section-${id}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="docs-overlay">
      <div className="docs-container">
        {/* Sidebar */}
        <aside className="docs-sidebar">
          <div className="docs-sidebar-header">
            <BookOpen size={20} color="var(--accent)" />
            <span>Documentacion</span>
          </div>

          <div className="docs-tabs">
            <button
              className={`docs-tab ${tab === 'user' ? 'active' : ''}`}
              onClick={() => { setTab('user'); setQuery(''); setActiveSection(null); }}
            >
              <Users size={14} />
              Guia de usuario
            </button>
            <button
              className={`docs-tab ${tab === 'tech' ? 'active' : ''}`}
              onClick={() => { setTab('tech'); setQuery(''); setActiveSection(null); }}
            >
              <Code2 size={14} />
              Tecnica
            </button>
          </div>

          <nav className="docs-nav">
            {sections.map(s => (
              <div key={s.id}>
                <button
                  className={`docs-nav-item ${activeSection === s.id ? 'active' : ''}`}
                  onClick={() => scrollToSection(s.id)}
                >
                  <ChevronRight size={12} />
                  {s.title}
                </button>
                {s.subsections?.map(sub => (
                  <button
                    key={sub.id}
                    className={`docs-nav-item sub ${activeSection === sub.id ? 'active' : ''}`}
                    onClick={() => scrollToSection(sub.id)}
                  >
                    {sub.title}
                  </button>
                ))}
              </div>
            ))}
          </nav>
        </aside>

        {/* Main content */}
        <div className="docs-main">
          <div className="docs-topbar">
            <div className="docs-search">
              <Search size={15} className="docs-search-icon" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Buscar en la documentacion... (Ctrl+F)"
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
              {query && (
                <span className="docs-search-count">
                  {matchCount} coincidencia{matchCount !== 1 ? 's' : ''}
                </span>
              )}
            </div>
            <button className="btn btn-icon" onClick={onClose} title="Cerrar">
              <X size={18} />
            </button>
          </div>

          <div className="docs-content" ref={contentRef}>
            {filtered.length === 0 ? (
              <div className="docs-empty">
                <Search size={32} color="var(--text-muted)" />
                <p>No se encontraron resultados para "{query}"</p>
              </div>
            ) : (
              filtered.map(section => (
                <div key={section.id} id={`doc-section-${section.id}`} className="docs-section">
                  <h2 className="docs-section-title">
                    {renderText(section.title, query)}
                  </h2>
                  {section.content && (
                    <div className="docs-section-body">
                      {renderContent(section.content, query)}
                    </div>
                  )}
                  {section.subsections?.map(sub => {
                    if (query && !sub.title.toLowerCase().includes(query.toLowerCase()) &&
                        !sub.content.toLowerCase().includes(query.toLowerCase()) &&
                        !section.title.toLowerCase().includes(query.toLowerCase())) {
                      return null;
                    }
                    return (
                      <div key={sub.id} id={`doc-section-${sub.id}`} className="docs-subsection">
                        <h3 className="docs-subsection-title">
                          {renderText(sub.title, query)}
                        </h3>
                        <div className="docs-section-body">
                          {renderContent(sub.content, query)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
