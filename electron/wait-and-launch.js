// Waits for Vite dev server, then launches Electron
import { spawn } from 'child_process';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, '..');
const url = 'http://localhost:5173';
const maxRetries = 30;
let retries = 0;

function check() {
  http.get(url, (res) => {
    if (res.statusCode === 200) {
      console.log('Vite ready, launching Electron...');
      // Find electron binary
      const electronPath = path.join(projectRoot, 'node_modules', '.bin', 'electron');
      const child = spawn(`"${electronPath}"`, ['.'], {
        cwd: projectRoot,
        stdio: 'inherit',
        shell: true,
      });
      child.on('exit', (code) => process.exit(code || 0));
    } else {
      retry();
    }
  }).on('error', retry);
}

function retry() {
  if (++retries > maxRetries) {
    console.error('Timeout waiting for Vite');
    process.exit(1);
  }
  setTimeout(check, 1000);
}

check();
