import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface PdfDocument {
  id?: number;
  name: string;
  file: ArrayBuffer;
  size: number;
  pages: number;
  thumbnail?: string;
  textContent?: string[];
  tags: string[];
  favorite: boolean;
  createdAt: Date;
  lastOpenedAt?: Date;
}

// ===== Electron API type =====
interface ElectronAPI {
  isElectron: boolean;
  getAllDocuments: () => Promise<any[]>;
  getDocument: (id: number) => Promise<any | null>;
  addDocument: (doc: any) => Promise<number>;
  updateDocument: (doc: any) => Promise<void>;
  deleteDocument: (id: number) => Promise<void>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

const isElectron = !!window.electronAPI?.isElectron;

// ===== Helpers: convert between ArrayBuffer and base64 =====
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer as ArrayBuffer;
}

// ===== Electron file-based storage =====
function docToIpc(doc: Omit<PdfDocument, 'id'> | PdfDocument): any {
  const { file, ...rest } = doc as any;
  return {
    ...rest,
    fileBase64: file ? arrayBufferToBase64(file) : undefined,
    createdAt: rest.createdAt instanceof Date ? rest.createdAt.toISOString() : rest.createdAt,
    lastOpenedAt: rest.lastOpenedAt instanceof Date ? rest.lastOpenedAt.toISOString() : rest.lastOpenedAt,
  };
}

function ipcToDoc(raw: any): PdfDocument {
  return {
    ...raw,
    file: raw.fileBase64 ? base64ToArrayBuffer(raw.fileBase64) : new ArrayBuffer(0),
    fileBase64: undefined,
    createdAt: new Date(raw.createdAt),
    lastOpenedAt: raw.lastOpenedAt ? new Date(raw.lastOpenedAt) : undefined,
  };
}

async function electronGetAll(): Promise<PdfDocument[]> {
  const raws = await window.electronAPI!.getAllDocuments();
  return raws.map(ipcToDoc);
}

async function electronGet(id: number): Promise<PdfDocument | undefined> {
  const raw = await window.electronAPI!.getDocument(id);
  return raw ? ipcToDoc(raw) : undefined;
}

async function electronAdd(doc: Omit<PdfDocument, 'id'>): Promise<number> {
  return window.electronAPI!.addDocument(docToIpc(doc));
}

async function electronUpdate(doc: PdfDocument): Promise<void> {
  return window.electronAPI!.updateDocument(docToIpc(doc));
}

async function electronDelete(id: number): Promise<void> {
  return window.electronAPI!.deleteDocument(id);
}

// ===== IndexedDB storage (browser fallback) =====
interface PdfVaultDB extends DBSchema {
  documents: {
    key: number;
    value: PdfDocument;
    indexes: {
      'by-name': string;
      'by-date': Date;
      'by-favorite': string;
    };
  };
}

let dbInstance: IDBPDatabase<PdfVaultDB> | null = null;

async function getDB() {
  if (dbInstance) return dbInstance;
  dbInstance = await openDB<PdfVaultDB>('pdf-vault', 2, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('documents')) {
        const store = db.createObjectStore('documents', {
          keyPath: 'id',
          autoIncrement: true,
        });
        store.createIndex('by-name', 'name');
        store.createIndex('by-date', 'createdAt');
        store.createIndex('by-favorite', 'favorite');
      }
    },
  });
  return dbInstance;
}

async function idbAdd(doc: Omit<PdfDocument, 'id'>): Promise<number> {
  const db = await getDB();
  return db.add('documents', doc as PdfDocument);
}

async function idbGetAll(): Promise<PdfDocument[]> {
  const db = await getDB();
  return db.getAll('documents');
}

async function idbGet(id: number): Promise<PdfDocument | undefined> {
  const db = await getDB();
  return db.get('documents', id);
}

async function idbUpdate(doc: PdfDocument): Promise<void> {
  const db = await getDB();
  await db.put('documents', doc);
}

async function idbDelete(id: number): Promise<void> {
  const db = await getDB();
  await db.delete('documents', id);
}

// ===== Unified API — auto-selects backend =====
export async function addDocument(doc: Omit<PdfDocument, 'id'>): Promise<number> {
  return isElectron ? electronAdd(doc) : idbAdd(doc);
}

export async function getAllDocuments(): Promise<PdfDocument[]> {
  return isElectron ? electronGetAll() : idbGetAll();
}

export async function getDocument(id: number): Promise<PdfDocument | undefined> {
  return isElectron ? electronGet(id) : idbGet(id);
}

export async function updateDocument(doc: PdfDocument): Promise<void> {
  return isElectron ? electronUpdate(doc) : idbUpdate(doc);
}

export async function deleteDocument(id: number): Promise<void> {
  return isElectron ? electronDelete(id) : idbDelete(id);
}
