import { useState, useEffect, useCallback, useRef } from 'react';
import {
  type PdfDocument,
  getAllDocuments,
  addDocument,
  deleteDocument,
  updateDocument,
  getDocument,
} from '../db';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export type SortMode = 'recent' | 'name' | 'size';
export type ViewMode = 'grid' | 'list';

export interface ContentMatch {
  page: number;
  snippet: string;
}

export interface ContentSearchResult {
  docId: number;
  docName: string;
  matches: ContentMatch[];
  totalMatches: number;
}

async function extractTextFromPdf(arrayBuffer: ArrayBuffer): Promise<string[]> {
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
  const textContent: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .map((item: any) => item.str)
      .join(' ');
    textContent.push(text);
  }
  pdf.destroy();
  return textContent;
}

async function processPdf(arrayBuffer: ArrayBuffer): Promise<{ thumbnail: string; pages: number; textContent: string[] }> {
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;

  // Thumbnail from page 1
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 0.5 });
  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const ctx = canvas.getContext('2d')!;
  await page.render({ canvasContext: ctx, viewport }).promise;
  const thumbnail = canvas.toDataURL('image/jpeg', 0.7);

  // Extract text from all pages
  const textContent: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const p = i === 1 ? page : await pdf.getPage(i);
    const content = await p.getTextContent();
    const text = content.items
      .map((item: any) => item.str)
      .join(' ');
    textContent.push(text);
  }

  const pages = pdf.numPages;
  pdf.destroy();
  return { thumbnail, pages, textContent };
}

export { extractTextFromPdf, processPdf };

export function usePdfStore() {
  const [documents, setDocuments] = useState<PdfDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('recent');
  const [filterFavorites, setFilterFavorites] = useState(false);
  const [filterTag, setFilterTag] = useState<string | null>(null);

  // Content search state
  const [contentSearchMode, setContentSearchMode] = useState(false);
  const [contentSearchResults, setContentSearchResults] = useState<ContentSearchResult[]>([]);
  const [contentSearching, setContentSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refresh = useCallback(async () => {
    const docs = await getAllDocuments();
    setDocuments(docs);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const upload = useCallback(async (files: File[]) => {
    const results: number[] = [];
    for (const file of files) {
      const arrayBuffer = await file.arrayBuffer();
      const fileCopy = arrayBuffer.slice(0);
      const { thumbnail, pages, textContent } = await processPdf(arrayBuffer);
      const id = await addDocument({
        name: file.name.replace(/\.pdf$/i, ''),
        file: fileCopy,
        size: file.size,
        pages,
        thumbnail,
        textContent,
        tags: [],
        favorite: false,
        createdAt: new Date(),
      });
      results.push(id);
    }
    await refresh();
    return results;
  }, [refresh]);

  const remove = useCallback(async (id: number) => {
    await deleteDocument(id);
    await refresh();
  }, [refresh]);

  const toggleFavorite = useCallback(async (id: number) => {
    const doc = await getDocument(id);
    if (doc) {
      doc.favorite = !doc.favorite;
      await updateDocument(doc);
      await refresh();
    }
  }, [refresh]);

  const addTag = useCallback(async (id: number, tag: string) => {
    const doc = await getDocument(id);
    if (doc && !doc.tags.includes(tag)) {
      doc.tags.push(tag);
      await updateDocument(doc);
      await refresh();
    }
  }, [refresh]);

  const removeTag = useCallback(async (id: number, tag: string) => {
    const doc = await getDocument(id);
    if (doc) {
      doc.tags = doc.tags.filter(t => t !== tag);
      await updateDocument(doc);
      await refresh();
    }
  }, [refresh]);

  const rename = useCallback(async (id: number, newName: string) => {
    const doc = await getDocument(id);
    if (doc) {
      doc.name = newName;
      await updateDocument(doc);
      await refresh();
    }
  }, [refresh]);

  const markOpened = useCallback(async (id: number) => {
    const doc = await getDocument(id);
    if (doc) {
      doc.lastOpenedAt = new Date();
      await updateDocument(doc);
    }
  }, []);

  // Content search with debounce
  const searchContent = useCallback(async (query: string) => {
    if (!query.trim()) {
      setContentSearchResults([]);
      setContentSearching(false);
      return;
    }

    setContentSearching(true);
    const allDocs = await getAllDocuments();
    const queryLower = query.toLowerCase();
    const results: ContentSearchResult[] = [];

    for (const doc of allDocs) {
      // Backfill: extract text for old docs that don't have it
      let textPages = doc.textContent;
      if (!textPages) {
        try {
          textPages = await extractTextFromPdf(doc.file);
          doc.textContent = textPages;
          await updateDocument(doc);
        } catch {
          continue;
        }
      }

      const matches: ContentMatch[] = [];
      for (let pageIdx = 0; pageIdx < textPages.length; pageIdx++) {
        const pageText = textPages[pageIdx];
        const pageLower = pageText.toLowerCase();
        let searchFrom = 0;
        while (true) {
          const idx = pageLower.indexOf(queryLower, searchFrom);
          if (idx === -1) break;
          const start = Math.max(0, idx - 40);
          const end = Math.min(pageText.length, idx + query.length + 40);
          const snippet =
            (start > 0 ? '...' : '') +
            pageText.slice(start, end) +
            (end < pageText.length ? '...' : '');
          matches.push({ page: pageIdx + 1, snippet });
          searchFrom = idx + 1;
        }
      }

      if (matches.length > 0) {
        results.push({
          docId: doc.id!,
          docName: doc.name,
          matches,
          totalMatches: matches.length,
        });
      }
    }

    setContentSearchResults(results);
    setContentSearching(false);
  }, []);

  // Debounced content search trigger
  useEffect(() => {
    if (!contentSearchMode) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      searchContent(searchQuery);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchQuery, contentSearchMode, searchContent]);

  // Clear content results when switching modes
  useEffect(() => {
    if (!contentSearchMode) {
      setContentSearchResults([]);
      setContentSearching(false);
    }
  }, [contentSearchMode]);

  // Filtered & sorted
  const filtered = documents
    .filter(d => {
      if (!contentSearchMode && searchQuery && !d.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      if (filterFavorites && !d.favorite) return false;
      if (filterTag && !d.tags.includes(filterTag)) return false;
      return true;
    })
    .sort((a, b) => {
      switch (sortMode) {
        case 'name': return a.name.localeCompare(b.name);
        case 'size': return b.size - a.size;
        case 'recent':
        default: return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

  const allTags = [...new Set(documents.flatMap(d => d.tags))];

  return {
    documents: filtered,
    allDocuments: documents,
    allTags,
    loading,
    searchQuery,
    setSearchQuery,
    sortMode,
    setSortMode,
    filterFavorites,
    setFilterFavorites,
    filterTag,
    setFilterTag,
    upload,
    remove,
    toggleFavorite,
    addTag,
    removeTag,
    rename,
    markOpened,
    getDocument,
    contentSearchMode,
    setContentSearchMode,
    contentSearchResults,
    contentSearching,
  };
}
