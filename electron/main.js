import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDev = !app.isPackaged;

// Data directory — lives inside the project so it travels with the repo
const appRoot = isDev
  ? path.join(__dirname, '..')
  : path.join(process.resourcesPath, '..'); // fallback for packaged

const dataDir = isDev
  ? path.join(__dirname, '..', 'data')
  : path.join(app.getPath('userData'), 'data');

const pdfsDir = path.join(dataDir, 'pdfs');
const thumbsDir = path.join(dataDir, 'thumbs');
const dbPath = path.join(dataDir, 'db.json');

// Ensure directories exist
function ensureDirs() {
  for (const dir of [dataDir, pdfsDir, thumbsDir]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify({ nextId: 1, documents: [] }), 'utf-8');
  }
}

function readDB() {
  const raw = fs.readFileSync(dbPath, 'utf-8');
  return JSON.parse(raw);
}

function writeDB(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf-8');
}

// ===== IPC Handlers =====

ipcMain.handle('db:getAll', () => {
  const db = readDB();
  return db.documents.map(doc => {
    const pdfPath = path.join(pdfsDir, `${doc.id}.pdf`);
    const thumbPath = path.join(thumbsDir, `${doc.id}.jpg`);

    // Read PDF bytes as base64
    let fileBase64 = null;
    if (fs.existsSync(pdfPath)) {
      fileBase64 = fs.readFileSync(pdfPath).toString('base64');
    }

    // Read thumbnail
    let thumbnail = doc.thumbnail || null;
    if (fs.existsSync(thumbPath)) {
      const thumbData = fs.readFileSync(thumbPath);
      thumbnail = 'data:image/jpeg;base64,' + thumbData.toString('base64');
    }

    return { ...doc, fileBase64, thumbnail };
  });
});

ipcMain.handle('db:get', (_event, id) => {
  const db = readDB();
  const doc = db.documents.find(d => d.id === id);
  if (!doc) return null;

  const pdfPath = path.join(pdfsDir, `${id}.pdf`);
  const thumbPath = path.join(thumbsDir, `${id}.jpg`);

  let fileBase64 = null;
  if (fs.existsSync(pdfPath)) {
    fileBase64 = fs.readFileSync(pdfPath).toString('base64');
  }

  let thumbnail = doc.thumbnail || null;
  if (fs.existsSync(thumbPath)) {
    const thumbData = fs.readFileSync(thumbPath);
    thumbnail = 'data:image/jpeg;base64,' + thumbData.toString('base64');
  }

  return { ...doc, fileBase64, thumbnail };
});

ipcMain.handle('db:add', (_event, doc) => {
  const db = readDB();
  const id = db.nextId++;
  const { fileBase64, thumbnail, ...meta } = doc;

  // Save PDF file
  if (fileBase64) {
    const pdfBuffer = Buffer.from(fileBase64, 'base64');
    fs.writeFileSync(path.join(pdfsDir, `${id}.pdf`), pdfBuffer);
  }

  // Save thumbnail
  if (thumbnail) {
    const thumbBase64 = thumbnail.replace(/^data:image\/\w+;base64,/, '');
    fs.writeFileSync(path.join(thumbsDir, `${id}.jpg`), Buffer.from(thumbBase64, 'base64'));
  }

  const newDoc = { ...meta, id, createdAt: doc.createdAt || new Date().toISOString() };
  db.documents.push(newDoc);
  writeDB(db);
  return id;
});

ipcMain.handle('db:update', (_event, doc) => {
  const db = readDB();
  const idx = db.documents.findIndex(d => d.id === doc.id);
  if (idx === -1) return;

  const { fileBase64, thumbnail, ...meta } = doc;

  // Update PDF file if provided
  if (fileBase64) {
    const pdfBuffer = Buffer.from(fileBase64, 'base64');
    fs.writeFileSync(path.join(pdfsDir, `${doc.id}.pdf`), pdfBuffer);
  }

  // Update thumbnail if provided
  if (thumbnail) {
    const thumbBase64 = thumbnail.replace(/^data:image\/\w+;base64,/, '');
    fs.writeFileSync(path.join(thumbsDir, `${doc.id}.jpg`), Buffer.from(thumbBase64, 'base64'));
  }

  // Update size if file was updated
  if (fileBase64) {
    meta.size = Buffer.from(fileBase64, 'base64').length;
  }

  db.documents[idx] = { ...db.documents[idx], ...meta };
  writeDB(db);
});

ipcMain.handle('db:delete', (_event, id) => {
  const db = readDB();
  db.documents = db.documents.filter(d => d.id !== id);
  writeDB(db);

  // Delete files
  const pdfPath = path.join(pdfsDir, `${id}.pdf`);
  const thumbPath = path.join(thumbsDir, `${id}.jpg`);
  if (fs.existsSync(pdfPath)) fs.unlinkSync(pdfPath);
  if (fs.existsSync(thumbPath)) fs.unlinkSync(thumbPath);
});

// ===== Window =====

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    title: 'PDF Chulo',
    icon: path.join(__dirname, '..', 'icon.ico'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  if (isDev) {
    win.loadURL('http://localhost:5173');
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  ensureDirs();
  createWindow();
});

app.on('window-all-closed', () => {
  app.quit();
});
