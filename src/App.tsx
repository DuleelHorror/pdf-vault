import { useState, useCallback, useRef, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import {
  Search, Upload, Grid3X3, List, Star, FileText,
  Trash2, Tag, Pencil, Download, X, HardDrive, Files, BookOpen,
  FileSearch, Loader2, HelpCircle, Sun, Moon,
} from 'lucide-react';
import { Toaster, toast } from 'react-hot-toast';
import { usePdfStore, type SortMode, type ViewMode } from './hooks/usePdfStore';
import { PdfViewer } from './components/PdfViewer';
import { TagModal } from './components/TagModal';
import { RenameModal } from './components/RenameModal';
import { Documentation } from './components/Documentation';
import type { PdfDocument } from './db';
import './App.css';

function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

function formatDate(date: Date) {
  return new Date(date).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function highlightText(text: string, query: string) {
  if (!query) return text;
  const parts: (string | { highlight: string })[] = [];
  const lower = text.toLowerCase();
  const qLower = query.toLowerCase();
  let lastIdx = 0;
  let searchFrom = 0;
  while (true) {
    const idx = lower.indexOf(qLower, searchFrom);
    if (idx === -1) break;
    if (idx > lastIdx) parts.push(text.slice(lastIdx, idx));
    parts.push({ highlight: text.slice(idx, idx + query.length) });
    lastIdx = idx + query.length;
    searchFrom = idx + 1;
  }
  if (lastIdx < text.length) parts.push(text.slice(lastIdx));
  return parts;
}

function App() {
  const store = usePdfStore();
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [viewingDoc, setViewingDoc] = useState<{ doc: PdfDocument; page?: number } | null>(null);
  const [tagModal, setTagModal] = useState<number | null>(null);
  const [renameModal, setRenameModal] = useState<PdfDocument | null>(null);
  const [showDocs, setShowDocs] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    localStorage.setItem('theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const pdfFiles = acceptedFiles.filter(f => f.type === 'application/pdf');
    if (pdfFiles.length === 0) {
      toast.error('Solo se aceptan archivos PDF');
      return;
    }
    toast.promise(store.upload(pdfFiles), {
      loading: `Subiendo ${pdfFiles.length} archivo(s)...`,
      success: `${pdfFiles.length} PDF(s) guardado(s)`,
      error: 'Error al guardar',
    });
  }, [store.upload]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    noClick: true,
  });

  const handleOpenDoc = async (doc: PdfDocument, page?: number) => {
    await store.markOpened(doc.id!);
    setViewingDoc({ doc, page });
  };

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (confirm('Eliminar este documento?')) {
      await store.remove(id);
      toast.success('Documento eliminado');
    }
  };

  const handleDownload = (e: React.MouseEvent, doc: PdfDocument) => {
    e.stopPropagation();
    const blob = new Blob([doc.file], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement('a');
    a.href = url;
    a.download = `${doc.name}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleContentResultClick = async (docId: number, page: number) => {
    const doc = await store.getDocument(docId);
    if (doc) {
      await store.markOpened(doc.id!);
      setViewingDoc({ doc, page });
    }
  };

  const totalSize = store.allDocuments.reduce((acc, d) => acc + d.size, 0);
  const totalPages = store.allDocuments.reduce((acc, d) => acc + d.pages, 0);

  return (
    <div className="app" {...getRootProps()}>
      <input {...getInputProps()} />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: darkMode ? '#1e1e2e' : '#ffffff',
            color: darkMode ? '#e8e4f0' : '#2d1b0e',
            border: darkMode ? '2px solid rgba(255,255,255,0.08)' : '2px solid rgba(0,0,0,0.08)',
            borderRadius: '14px',
            fontFamily: "'Nunito', sans-serif",
            fontWeight: 600,
            boxShadow: darkMode
              ? '0 8px 30px rgba(0,0,0,0.4)'
              : '0 8px 30px rgba(255, 107, 53, 0.12), 0 4px 12px rgba(0,0,0,0.06)',
          },
          success: {
            iconTheme: { primary: '#22c55e', secondary: darkMode ? '#1e1e2e' : '#ffffff' },
          },
          error: {
            iconTheme: { primary: '#ef4444', secondary: darkMode ? '#1e1e2e' : '#ffffff' },
          },
        }}
      />

      {/* Drag overlay */}
      {isDragActive && (
        <div className="dropzone-overlay">
          <div className="dropzone-box">
            <Upload size={48} color="#6c5ce7" />
            <h2>Suelta tus PDFs aqui</h2>
            <p>Se guardaran de forma local en tu navegador</p>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="header">
        <div className="logo">
          <div className="logo-icon">
            <BookOpen size={22} color="white" />
          </div>
          <span>PDF Chulo</span>
        </div>

        <div className="search-bar">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder={store.contentSearchMode ? 'Buscar dentro de PDFs...' : 'Buscar documentos...'}
            value={store.searchQuery}
            onChange={e => store.setSearchQuery(e.target.value)}
          />
          <button
            className={`search-mode-toggle ${store.contentSearchMode ? 'active' : ''}`}
            onClick={() => store.setContentSearchMode(!store.contentSearchMode)}
            title={store.contentSearchMode ? 'Buscar por nombre' : 'Buscar en contenido'}
          >
            <FileSearch size={16} />
          </button>
        </div>

        <div className="header-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            multiple
            style={{ display: 'none' }}
            onChange={e => {
              if (e.target.files) onDrop(Array.from(e.target.files));
              e.target.value = '';
            }}
          />
          <button className="btn btn-primary" onClick={() => fileInputRef.current?.click()}>
            <Upload size={16} /> Subir PDF
          </button>
          <button className="btn" onClick={() => setShowDocs(true)} title="Documentacion">
            <HelpCircle size={16} /> Docs
          </button>
          <button className="theme-toggle" onClick={() => setDarkMode(d => !d)} title={darkMode ? 'Modo dia' : 'Modo noche'}>
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      {/* Content search results panel */}
      {store.contentSearchMode && store.searchQuery.trim() && (
        <div className="content-search-panel">
          {store.contentSearching ? (
            <div className="content-search-loading">
              <Loader2 size={20} className="spinner" />
              <span>Buscando en el contenido de los PDFs...</span>
            </div>
          ) : store.contentSearchResults.length === 0 ? (
            <div className="content-search-empty">
              <span>Sin resultados para "{store.searchQuery}"</span>
            </div>
          ) : (
            <div className="content-search-results">
              {store.contentSearchResults.map(result => (
                <div key={result.docId} className="content-result-doc">
                  <div className="content-result-header">
                    <FileText size={14} />
                    <span className="content-result-name">{result.docName}</span>
                    <span className="content-result-count">{result.totalMatches} coincidencia{result.totalMatches !== 1 ? 's' : ''}</span>
                  </div>
                  <div className="content-result-matches">
                    {result.matches.slice(0, 5).map((match, i) => {
                      const parts = highlightText(match.snippet, store.searchQuery);
                      return (
                        <div
                          key={i}
                          className="content-result-snippet"
                          onClick={() => handleContentResultClick(result.docId, match.page)}
                        >
                          <span className="snippet-page">Pag. {match.page}</span>
                          <span className="snippet-text">
                            {Array.isArray(parts)
                              ? parts.map((part, j) =>
                                  typeof part === 'string'
                                    ? <span key={j}>{part}</span>
                                    : <mark key={j} className="snippet-highlight">{part.highlight}</mark>
                                )
                              : parts
                            }
                          </span>
                        </div>
                      );
                    })}
                    {result.matches.length > 5 && (
                      <div className="content-result-more">
                        +{result.matches.length - 5} mas...
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Stats */}
      {store.allDocuments.length > 0 && (
        <div className="stats-bar">
          <div className="stat-item">
            <Files size={14} />
            <span className="stat-value">{store.allDocuments.length}</span> documentos
          </div>
          <div className="stat-item">
            <BookOpen size={14} />
            <span className="stat-value">{totalPages}</span> paginas
          </div>
          <div className="stat-item">
            <HardDrive size={14} />
            <span className="stat-value">{formatSize(totalSize)}</span> almacenado
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="toolbar">
        <div className="toolbar-left">
          <button
            className={`btn ${store.filterFavorites ? 'active' : ''}`}
            onClick={() => store.setFilterFavorites(!store.filterFavorites)}
          >
            <Star size={14} /> Favoritos
          </button>
          {store.allTags.map(tag => (
            <span
              key={tag}
              className={`tag-chip ${store.filterTag === tag ? 'active' : ''}`}
              onClick={() => store.setFilterTag(store.filterTag === tag ? null : tag)}
            >
              {tag}
              {store.filterTag === tag && (
                <X size={12} className="remove-tag" onClick={e => { e.stopPropagation(); store.setFilterTag(null); }} />
              )}
            </span>
          ))}
        </div>
        <div className="toolbar-right">
          <select
            className="btn"
            value={store.sortMode}
            onChange={e => store.setSortMode(e.target.value as SortMode)}
            style={{ appearance: 'none', paddingRight: 12 }}
          >
            <option value="recent">Recientes</option>
            <option value="name">Nombre</option>
            <option value="size">Tamano</option>
          </select>
          <button
            className={`btn btn-icon ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
          >
            <Grid3X3 size={16} />
          </button>
          <button
            className={`btn btn-icon ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            <List size={16} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="content">
        {store.loading ? (
          <div className="empty-state">
            <p>Cargando...</p>
          </div>
        ) : store.documents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <FileText size={40} color="#6c5ce7" />
            </div>
            <h2>
              {store.searchQuery || store.filterFavorites || store.filterTag
                ? 'No se ha encontrado nada'
                : 'Todavia no has guardado ningun documento'}
            </h2>
            <p>
              {store.searchQuery || store.filterFavorites || store.filterTag
                ? 'Prueba a buscar con otras palabras o quita los filtros que tengas puestos'
                : 'Para empezar, pulsa el boton "Subir PDF" o arrastra un archivo PDF desde una carpeta de tu ordenador y sueltalo aqui'}
            </p>
            {!store.searchQuery && !store.filterFavorites && !store.filterTag && (
              <button className="btn btn-primary" onClick={() => fileInputRef.current?.click()}>
                <Upload size={16} /> Guardar mi primer PDF
              </button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="documents-grid">
            {store.documents.map(doc => (
              <div
                key={doc.id}
                className="doc-card"
                onClick={() => handleOpenDoc(doc)}
                style={{ animationDelay: `${(store.documents.indexOf(doc)) * 0.05}s` }}
              >
                <div className="doc-card-thumbnail">
                  {doc.thumbnail ? (
                    <img src={doc.thumbnail} alt={doc.name} />
                  ) : (
                    <div className="placeholder-thumb">
                      <FileText size={40} />
                      <span>PDF</span>
                    </div>
                  )}
                  <button
                    className={`doc-card-favorite ${doc.favorite ? 'is-fav' : ''}`}
                    onClick={e => { e.stopPropagation(); store.toggleFavorite(doc.id!); }}
                  >
                    <Star size={16} fill={doc.favorite ? 'currentColor' : 'none'} />
                  </button>
                  <div className="doc-card-actions">
                    <button onClick={e => { e.stopPropagation(); setTagModal(doc.id!); }} title="Etiqueta">
                      <Tag size={14} />
                    </button>
                    <button onClick={e => { e.stopPropagation(); setRenameModal(doc); }} title="Renombrar">
                      <Pencil size={14} />
                    </button>
                    <button onClick={e => handleDownload(e, doc)} title="Descargar">
                      <Download size={14} />
                    </button>
                    <button className="delete-btn" onClick={e => handleDelete(e, doc.id!)} title="Eliminar">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="doc-card-info">
                  <div className="doc-card-name" title={doc.name}>{doc.name}</div>
                  <div className="doc-card-meta">
                    <span>{doc.pages} pag.</span>
                    <span>{formatSize(doc.size)}</span>
                    <span>{formatDate(doc.createdAt)}</span>
                  </div>
                  {doc.tags.length > 0 && (
                    <div className="doc-card-tags">
                      {doc.tags.map(tag => (
                        <span key={tag} className="tag-chip">{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="documents-list">
            {store.documents.map(doc => (
              <div key={doc.id} className="doc-row" onClick={() => handleOpenDoc(doc)}>
                <div className="doc-row-thumb">
                  {doc.thumbnail ? (
                    <img src={doc.thumbnail} alt="" />
                  ) : (
                    <FileText size={20} color="var(--text-muted)" />
                  )}
                </div>
                <div className="doc-row-name">{doc.name}</div>
                <div className="doc-row-meta">{doc.pages} pag.</div>
                <div className="doc-row-meta">{formatSize(doc.size)}</div>
                <div style={{ textAlign: 'center' }}>
                  <button
                    className="btn btn-icon"
                    style={{ border: 'none', background: 'none', padding: 4 }}
                    onClick={e => { e.stopPropagation(); store.toggleFavorite(doc.id!); }}
                  >
                    <Star size={14} color={doc.favorite ? 'var(--warning)' : 'var(--text-muted)'} fill={doc.favorite ? 'var(--warning)' : 'none'} />
                  </button>
                </div>
                <div className="doc-row-actions">
                  <button className="btn btn-icon" onClick={e => { e.stopPropagation(); setTagModal(doc.id!); }}>
                    <Tag size={14} />
                  </button>
                  <button className="btn btn-icon btn-danger" onClick={e => handleDelete(e, doc.id!)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* PDF Viewer */}
      {viewingDoc && (
        <PdfViewer
          document={viewingDoc.doc}
          initialPage={viewingDoc.page}
          onClose={() => setViewingDoc(null)}
          onDocumentUpdated={(updatedDoc) => setViewingDoc({ doc: updatedDoc, page: viewingDoc.page })}
        />
      )}

      {/* Tag Modal */}
      {tagModal !== null && (
        <TagModal
          existingTags={store.allTags}
          onAdd={tag => store.addTag(tagModal, tag)}
          onClose={() => setTagModal(null)}
        />
      )}

      {/* Rename Modal */}
      {renameModal && (
        <RenameModal
          currentName={renameModal.name}
          onRename={name => store.rename(renameModal.id!, name)}
          onClose={() => setRenameModal(null)}
        />
      )}

      {/* Documentation */}
      {showDocs && <Documentation onClose={() => setShowDocs(false)} />}
    </div>
  );
}

export default App;
