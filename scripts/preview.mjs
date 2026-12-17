import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function sendResponse(res, status, contentType, body, method) {
  res.writeHead(status, {
    'Content-Type': contentType,
    'Content-Length': Buffer.byteLength(body),
  });
  if (method === 'HEAD') {
    res.end();
    return;
  }
  res.end(body);
}

/**
 * Create a zero-dependency static HTTP server for `dist/`.
 * @param {{ distDir?: string }} [options]
 * @returns {http.Server}
 */
export function createPreviewServer({ distDir = path.join(REPO_ROOT, 'dist') } = {}) {
  const rootDir = path.resolve(distDir);

  return http.createServer((req, res) => {
    const method = req.method || 'GET';
    if (method !== 'GET' && method !== 'HEAD') {
      sendResponse(res, 405, 'text/plain; charset=utf-8', 'Method Not Allowed\n', method);
      return;
    }

    let rawPath;
    try {
      const urlObj = new URL(req.url || '/', 'http://127.0.0.1');
      rawPath = decodeURIComponent(urlObj.pathname);
    } catch {
      sendResponse(res, 400, 'text/plain; charset=utf-8', 'Bad Request\n', method);
      return;
    }

    const relative = rawPath.replace(/^\/+/, '');
    let candidate = path.resolve(rootDir, relative);

    if (candidate !== rootDir && !candidate.startsWith(`${rootDir}${path.sep}`)) {
      sendResponse(res, 403, 'text/plain; charset=utf-8', 'Forbidden\n', method);
      return;
    }

    if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
      candidate = path.join(candidate, 'index.html');
    }

    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      const ext = path.extname(candidate).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const body = fs.readFileSync(candidate);
      sendResponse(res, 200, contentType, body, method);
      return;
    }

    const notFoundPath = path.join(rootDir, '404.html');
    if (fs.existsSync(notFoundPath) && fs.statSync(notFoundPath).isFile()) {
      const body = fs.readFileSync(notFoundPath);
      sendResponse(res, 404, 'text/html; charset=utf-8', body, method);
      return;
    }

    sendResponse(res, 404, 'text/plain; charset=utf-8', 'Not Found\n', method);
  });
}

function parseCliArgs(argv) {
  let port = Number(process.env.PORT || 4173);
  let distDir = path.join(REPO_ROOT, 'dist');

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--port' && argv[i + 1]) {
      port = Number(argv[i + 1]);
      i += 1;
    } else if (arg.startsWith('--port=')) {
      port = Number(arg.slice('--port='.length));
    } else if (arg === '--dist' && argv[i + 1]) {
      distDir = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    } else if (arg.startsWith('--dist=')) {
      distDir = path.resolve(process.cwd(), arg.slice('--dist='.length));
    }
  }

  return { port, distDir };
}

function main() {
  const { port, distDir } = parseCliArgs(process.argv.slice(2));
  if (!fs.existsSync(distDir)) {
    console.error(`ERROR: dist directory not found at ${distDir}. Run "npm run build" first.`);
    process.exit(1);
  }
  const server = createPreviewServer({ distDir });
  server.listen(port, '127.0.0.1', () => {
    const addr = server.address();
    const activePort = typeof addr === 'object' && addr ? addr.port : port;
    console.log(`Preview server running at http://127.0.0.1:${activePort} (serving ${distDir})`);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
