/* Zero-dependency static server for Conditor Tecnologia's dist/ bundle on Cloud Run. */
'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const zlib = require('node:zlib');

const PORT = Number(process.env.PORT) || 8080;
const HOST = '0.0.0.0';
const DIST_DIR = path.resolve(__dirname, 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
};

const COMPRESSIBLE_EXTS = new Set([
  '.html',
  '.css',
  '.js',
  '.mjs',
  '.json',
  '.webmanifest',
  '.xml',
  '.txt',
  '.svg',
]);

const STREAMABLE_EXTS = new Set(['.webm', '.mp4', '.mp3', '.wav', '.ogg']);
const HASHED_ASSET_RE = /\.[a-f0-9]{8}\.(?:js|css)$/i;

const BASE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000',
};

function getCacheControl(relPath, ext) {
  if (ext === '.html' || relPath === 'sw.js' || relPath === 'manifest.webmanifest') {
    return 'no-cache';
  }
  if (HASHED_ASSET_RE.test(relPath) || ext === '.woff2') {
    return 'public, max-age=31536000, immutable';
  }
  return 'public, max-age=86400';
}

function sendError(res, status, message, method) {
  res.writeHead(status, {
    ...BASE_HEADERS,
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  if (method === 'HEAD') {
    res.end();
    return;
  }
  res.end(message);
}

function resolveDistPath(rawPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(rawPathname);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;

  let normalized = path.posix.normalize(decoded);
  if (normalized === '/' || normalized === '') normalized = '/index.html';
  else if (normalized.endsWith('/')) normalized += 'index.html';

  const relPath = normalized.replace(/^\/+/, '');
  const fullPath = path.resolve(DIST_DIR, relPath);
  if (fullPath !== DIST_DIR && !fullPath.startsWith(DIST_DIR + path.sep)) {
    return null;
  }
  return { relPath, fullPath };
}

function parseRangeHeader(rangeHeader, totalSize) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
  if (!match) return null;

  const [, startStr, endStr] = match;
  if (startStr === '' && endStr === '') return null;

  let start;
  let end;
  if (startStr === '') {
    const suffix = Number(endStr);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return null;
    start = Math.max(0, totalSize - suffix);
    end = totalSize - 1;
  } else {
    start = Number(startStr);
    end = endStr === '' ? totalSize - 1 : Number(endStr);
  }

  if (
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(end) ||
    start < 0 ||
    end < start ||
    start >= totalSize
  ) {
    return null;
  }

  return { start, end: Math.min(end, totalSize - 1) };
}

const server = http.createServer((req, res) => {
  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    sendError(res, 405, 'Method Not Allowed', method);
    return;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(req.url || '/', 'http://localhost');
  } catch {
    sendError(res, 400, 'Bad Request', method);
    return;
  }

  if (parsedUrl.pathname === '/servicos' || parsedUrl.pathname === '/servicos/') {
    res.writeHead(301, { ...BASE_HEADERS, Location: '/servicos.html' });
    res.end();
    return;
  }

  const target = resolveDistPath(parsedUrl.pathname);
  if (!target) {
    sendError(res, 400, 'Bad Request', method);
    return;
  }

  fs.stat(target.fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      sendError(res, 404, 'Not Found', method);
      return;
    }

    // Confirm realpath stays inside dist/ in case of unexpected symlinks
    fs.realpath(target.fullPath, (rpErr, realFile) => {
      if (rpErr || (realFile !== DIST_DIR && !realFile.startsWith(DIST_DIR + path.sep))) {
        sendError(res, 403, 'Forbidden', method);
        return;
      }

      const ext = path.extname(realFile).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const cacheControl = getCacheControl(target.relPath, ext);
      const etag = `"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
      const headers = {
        ...BASE_HEADERS,
        'Content-Type': contentType,
        'Cache-Control': cacheControl,
        ETag: etag,
      };

      if (STREAMABLE_EXTS.has(ext)) {
        headers['Accept-Ranges'] = 'bytes';
      }

      if (req.headers['if-none-match'] === etag && !req.headers.range) {
        res.writeHead(304, headers);
        res.end();
        return;
      }

      // Support HTTP 206 byte ranges for video and audio scrubbing
      if (req.headers.range && STREAMABLE_EXTS.has(ext)) {
        const range = parseRangeHeader(req.headers.range, stat.size);
        if (!range) {
          res.writeHead(416, {
            ...headers,
            'Content-Range': `bytes */${stat.size}`,
          });
          res.end();
          return;
        }
        const chunkSize = range.end - range.start + 1;
        res.writeHead(206, {
          ...headers,
          'Content-Range': `bytes ${range.start}-${range.end}/${stat.size}`,
          'Content-Length': chunkSize,
        });
        if (method === 'HEAD') {
          res.end();
          return;
        }
        const stream = fs.createReadStream(realFile, { start: range.start, end: range.end });
        stream.on('error', () => res.destroy());
        stream.pipe(res);
        return;
      }

      const acceptEncoding = String(req.headers['accept-encoding'] || '');
      const shouldGzip = COMPRESSIBLE_EXTS.has(ext) && /\bgzip\b/.test(acceptEncoding);

      if (shouldGzip) {
        headers['Content-Encoding'] = 'gzip';
        headers.Vary = 'Accept-Encoding';
        res.writeHead(200, headers);
        if (method === 'HEAD') {
          res.end();
          return;
        }
        const stream = fs.createReadStream(realFile);
        const gzip = zlib.createGzip({ level: 6 });
        stream.on('error', () => res.destroy());
        gzip.on('error', () => res.destroy());
        stream.pipe(gzip).pipe(res);
        return;
      }

      headers['Content-Length'] = stat.size;
      res.writeHead(200, headers);
      if (method === 'HEAD') {
        res.end();
        return;
      }
      const stream = fs.createReadStream(realFile);
      stream.on('error', () => res.destroy());
      stream.pipe(res);
    });
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Conditor static server listening on http://${HOST}:${PORT}`);
});

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
