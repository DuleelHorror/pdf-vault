import { useEffect, useRef, useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';
import {
  X, ZoomIn, ZoomOut, Download, ChevronLeft, ChevronRight,
  Search, Replace, ChevronUp, ChevronDown,
} from 'lucide-react';
import type { PdfDocument } from '../db';
import { getDocument as getDoc, updateDocument } from '../db';
import { findTextPositions, replaceTextInPdf, type TextMatch } from '../utils/pdfTextReplace';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

interface Props {
  document: PdfDocument;
  onClose: () => void;
  initialPage?: number;
  onDocumentUpdated?: (doc: PdfDocument) => void;
}

async function generateThumbnail(pdfBytes: ArrayBuffer): Promise<string> {
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(pdfBytes.slice(0)) }).promise;
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 0.5 });
  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const ctx = canvas.getContext('2d')!;
  await page.render({ canvasContext: ctx, viewport }).promise;
  const thumbnail = canvas.toDataURL('image/jpeg', 0.7);
  pdf.destroy();
  return thumbnail;
}

async function extractTextFromPdf(arrayBuffer: ArrayBuffer): Promise<string[]> {
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)) }).promise;
  const textContent: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items.map((item: any) => item.str).join(' ');
    textContent.push(text);
  }
  pdf.destroy();
  return textContent;
}

export function PdfViewer({ document: doc, onClose, initialPage, onDocumentUpdated }: Props) {
  const [scale, setScale] = useState(1.2);
  const [currentPage, setCurrentPage] = useState(initialPage || 1);
  const [totalPages, setTotalPages] = useState(0);
  const [currentDoc, setCurrentDoc] = useState(doc);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const highlightCanvasRef = useRef<HTMLCanvasElement>(null);
  const pdfRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const canvasWrapperRef = useRef<HTMLDivElement>(null);

  // Find & Replace state
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [findText, setFindText] = useState('');
  const [replaceWith, setReplaceWith] = useState('');
  const [matches, setMatches] = useState<TextMatch[]>([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
  const [isReplacing, setIsReplacing] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [noTextMessage, setNoTextMessage] = useState('');
  const findInputRef = useRef<HTMLInputElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Page height for coordinate conversion
  const [pageHeight, setPageHeight] = useState(0);

  useEffect(() => {
    const load = async () => {
      const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(currentDoc.file.slice(0)) }).promise;
      pdfRef.current = pdf;
      setTotalPages(pdf.numPages);
      const startPage = initialPage || 1;
      setCurrentPage(startPage);
      renderPage(pdf, startPage, scale);
    };
    load();
    return () => {
      pdfRef.current?.destroy();
    };
  }, [currentDoc]);

  useEffect(() => {
    if (pdfRef.current) {
      renderPage(pdfRef.current, currentPage, scale);
    }
  }, [currentPage, scale]);

  const renderPage = async (pdf: pdfjsLib.PDFDocumentProxy, pageNum: number, s: number) => {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: s });
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d')!;
    await page.render({ canvasContext: ctx, viewport }).promise;

    // Store page height in PDF units for coordinate conversion
    const defaultViewport = page.getViewport({ scale: 1 });
    setPageHeight(defaultViewport.height);

    // Update highlight canvas size
    const hlCanvas = highlightCanvasRef.current;
    if (hlCanvas) {
      hlCanvas.width = viewport.width;
      hlCanvas.height = viewport.height;
    }

    // Redraw highlights after render
    drawHighlights(s, defaultViewport.height);
  };

  const drawHighlights = useCallback((s: number, pgHeight: number) => {
    const hlCanvas = highlightCanvasRef.current;
    if (!hlCanvas) return;
    const ctx = hlCanvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, hlCanvas.width, hlCanvas.height);

    const pageMatches = matches.filter(m => m.page === currentPage);
    if (pageMatches.length === 0) return;

    // Find the global index offset for current page matches
    let globalOffset = 0;
    for (const m of matches) {
      if (m.page === currentPage) break;
      globalOffset++;
    }

    pageMatches.forEach((match, localIdx) => {
      const globalIdx = globalOffset + localIdx;
      const isActive = globalIdx === currentMatchIndex;

      for (const rect of match.rects) {
        const canvasX = rect.x * s;
        const canvasY = (pgHeight - rect.y - rect.height) * s;
        const w = rect.width * s;
        const h = rect.height * s;

        if (isActive) {
          ctx.fillStyle = 'rgba(255, 165, 0, 0.4)';
          ctx.fillRect(canvasX, canvasY, w, h);
          ctx.strokeStyle = 'rgba(255, 140, 0, 0.9)';
          ctx.lineWidth = 2;
          ctx.strokeRect(canvasX, canvasY, w, h);
        } else {
          ctx.fillStyle = 'rgba(255, 255, 0, 0.35)';
          ctx.fillRect(canvasX, canvasY, w, h);
        }
      }
    });
  }, [matches, currentMatchIndex, currentPage]);

  // Redraw highlights when matches or active index changes
  useEffect(() => {
    if (pageHeight > 0) {
      drawHighlights(scale, pageHeight);
    }
  }, [matches, currentMatchIndex, currentPage, scale, pageHeight, drawHighlights]);

  const handleDownload = () => {
    const blob = new Blob([currentDoc.file], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement('a');
    a.href = url;
    a.download = `${currentDoc.name}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Search for text
  const doSearch = useCallback(async (text: string) => {
    if (!text.trim()) {
      setMatches([]);
      setCurrentMatchIndex(0);
      setNoTextMessage('');
      return;
    }

    setIsSearching(true);
    setNoTextMessage('');
    try {
      const results = await findTextPositions(currentDoc.file, text);
      setMatches(results);
      setCurrentMatchIndex(0);

      if (results.length === 0) {
        // Check if PDF has any extractable text at all
        const textContent = currentDoc.textContent || [];
        const hasText = textContent.some(t => t.trim().length > 0);
        if (!hasText) {
          setNoTextMessage('No se encontro texto extraible en este PDF');
        }
      }

      // Navigate to the page of the first match
      if (results.length > 0) {
        setCurrentPage(results[0].page);
      }
    } finally {
      setIsSearching(false);
    }
  }, [currentDoc]);

  // Debounced search
  useEffect(() => {
    if (!showFindReplace) return;
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      doSearch(findText);
    }, 400);
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [findText, showFindReplace, doSearch]);

  const navigateMatch = (direction: 'next' | 'prev') => {
    if (matches.length === 0) return;
    let newIdx: number;
    if (direction === 'next') {
      newIdx = (currentMatchIndex + 1) % matches.length;
    } else {
      newIdx = (currentMatchIndex - 1 + matches.length) % matches.length;
    }
    setCurrentMatchIndex(newIdx);
    setCurrentPage(matches[newIdx].page);
  };

  const handleReplace = async () => {
    if (matches.length === 0 || isReplacing) return;
    setIsReplacing(true);
    try {
      const matchToReplace = [matches[currentMatchIndex]];
      const newBytes = await replaceTextInPdf(currentDoc.file, matchToReplace, replaceWith);

      await reloadPdfAfterReplace(newBytes);
    } finally {
      setIsReplacing(false);
    }
  };

  const handleReplaceAll = async () => {
    if (matches.length === 0 || isReplacing) return;
    setIsReplacing(true);
    try {
      const newBytes = await replaceTextInPdf(currentDoc.file, matches, replaceWith);
      await reloadPdfAfterReplace(newBytes);
    } finally {
      setIsReplacing(false);
    }
  };

  const reloadPdfAfterReplace = async (newBytes: ArrayBuffer) => {
    // Generate new thumbnail and extract text
    const [thumbnail, textContent] = await Promise.all([
      generateThumbnail(newBytes),
      extractTextFromPdf(newBytes),
    ]);

    // Update document in DB
    const freshDoc = await getDoc(currentDoc.id!);
    if (!freshDoc) return;

    freshDoc.file = newBytes;
    freshDoc.size = newBytes.byteLength;
    freshDoc.thumbnail = thumbnail;
    freshDoc.textContent = textContent;
    await updateDocument(freshDoc);

    // Destroy old PDF proxy
    pdfRef.current?.destroy();
    pdfRef.current = null;

    // Update local state to trigger re-render
    setCurrentDoc({ ...freshDoc });
    onDocumentUpdated?.(freshDoc);

    // Re-search to update matches
    setMatches([]);
    setCurrentMatchIndex(0);
    if (findText.trim()) {
      // Small delay to let the new PDF load
      setTimeout(() => doSearch(findText), 300);
    }
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      // Don't handle shortcuts when typing in inputs
      const target = e.target as HTMLElement;
      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';

      if (e.key === 'Escape') {
        if (showFindReplace) {
          setShowFindReplace(false);
          setMatches([]);
          setFindText('');
          setReplaceWith('');
          setNoTextMessage('');
        } else {
          onClose();
        }
        return;
      }

      // Ctrl+H to toggle find/replace
      if ((e.ctrlKey || e.metaKey) && e.key === 'h') {
        e.preventDefault();
        setShowFindReplace(prev => {
          const next = !prev;
          if (next) {
            setTimeout(() => findInputRef.current?.focus(), 50);
          } else {
            setMatches([]);
            setFindText('');
            setReplaceWith('');
            setNoTextMessage('');
          }
          return next;
        });
        return;
      }

      // Enter in find input navigates to next match
      if (e.key === 'Enter' && isInput && showFindReplace) {
        e.preventDefault();
        navigateMatch(e.shiftKey ? 'prev' : 'next');
        return;
      }

      if (isInput) return;

      if (e.key === 'ArrowRight' && currentPage < totalPages) setCurrentPage(p => p + 1);
      if (e.key === 'ArrowLeft' && currentPage > 1) setCurrentPage(p => p - 1);
      if (e.key === '+' || e.key === '=') setScale(s => Math.min(s + 0.2, 3));
      if (e.key === '-') setScale(s => Math.max(s - 0.2, 0.4));
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentPage, totalPages, onClose, showFindReplace, matches, currentMatchIndex]);

  const toggleFindReplace = () => {
    setShowFindReplace(prev => {
      const next = !prev;
      if (next) {
        setTimeout(() => findInputRef.current?.focus(), 50);
      } else {
        setMatches([]);
        setFindText('');
        setReplaceWith('');
        setNoTextMessage('');
      }
      return next;
    });
  };

  return (
    <div className="viewer-overlay">
      <div className="viewer-header">
        <div className="viewer-title">{currentDoc.name}</div>
        <div className="viewer-controls">
          <button
            className={`btn btn-icon ${showFindReplace ? 'active' : ''}`}
            onClick={toggleFindReplace}
            title="Buscar y reemplazar (Ctrl+H)"
          >
            <Search size={18} />
          </button>
          <div style={{ width: 1, height: 24, background: 'var(--border)', margin: '0 4px' }} />
          <button className="btn btn-icon" onClick={() => setScale(s => Math.max(s - 0.2, 0.4))}>
            <ZoomOut size={18} />
          </button>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', minWidth: 50, textAlign: 'center' }}>
            {Math.round(scale * 100)}%
          </span>
          <button className="btn btn-icon" onClick={() => setScale(s => Math.min(s + 0.2, 3))}>
            <ZoomIn size={18} />
          </button>
          <div style={{ width: 1, height: 24, background: 'var(--border)', margin: '0 4px' }} />
          <button className="btn btn-icon" onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} disabled={currentPage <= 1}>
            <ChevronLeft size={18} />
          </button>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', minWidth: 70, textAlign: 'center' }}>
            {currentPage} / {totalPages}
          </span>
          <button className="btn btn-icon" onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} disabled={currentPage >= totalPages}>
            <ChevronRight size={18} />
          </button>
          <div style={{ width: 1, height: 24, background: 'var(--border)', margin: '0 4px' }} />
          <button className="btn btn-icon" onClick={handleDownload}>
            <Download size={18} />
          </button>
          <button className="btn btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Find & Replace Panel */}
      {showFindReplace && (
        <div className="find-replace-panel">
          <div className="find-replace-inputs">
            <div className="find-replace-row">
              <Search size={14} className="find-replace-icon" />
              <input
                ref={findInputRef}
                type="text"
                placeholder="Buscar texto..."
                value={findText}
                onChange={e => setFindText(e.target.value)}
              />
            </div>
            <div className="find-replace-row">
              <Replace size={14} className="find-replace-icon" />
              <input
                type="text"
                placeholder="Reemplazar con..."
                value={replaceWith}
                onChange={e => setReplaceWith(e.target.value)}
              />
            </div>
          </div>
          <div className="find-replace-actions">
            <span className="find-replace-counter">
              {isSearching
                ? 'Buscando...'
                : noTextMessage
                  ? noTextMessage
                  : matches.length > 0
                    ? `${currentMatchIndex + 1} de ${matches.length}`
                    : findText.trim()
                      ? '0 coincidencias'
                      : ''}
            </span>
            <div className="find-replace-buttons">
              <button
                className="btn btn-icon"
                onClick={() => navigateMatch('prev')}
                disabled={matches.length === 0}
                title="Anterior"
              >
                <ChevronUp size={16} />
              </button>
              <button
                className="btn btn-icon"
                onClick={() => navigateMatch('next')}
                disabled={matches.length === 0}
                title="Siguiente"
              >
                <ChevronDown size={16} />
              </button>
              <button
                className="btn"
                onClick={handleReplace}
                disabled={matches.length === 0 || isReplacing}
              >
                Reemplazar
              </button>
              <button
                className="btn"
                onClick={handleReplaceAll}
                disabled={matches.length === 0 || isReplacing}
              >
                Reemplazar todo
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="viewer-body">
        <div className="canvas-wrapper" ref={canvasWrapperRef}>
          <canvas ref={canvasRef} />
          <canvas ref={highlightCanvasRef} className="highlight-canvas" />
        </div>
      </div>
    </div>
  );
}
