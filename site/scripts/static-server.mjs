import { readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
};

const isFile = (path) => statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;

export function resolveFile(root, pathname) {
  const target = join(root, normalize(decodeURIComponent(pathname)));
  return [target, join(target, 'index.html')].find(isFile);
}

function respond(root, request, response) {
  const { pathname } = new URL(request.url, 'http://localhost');
  const file = resolveFile(root, pathname);
  const served = file ?? join(root, '404/index.html');
  const body = readFileSync(served);
  response.writeHead(file ? 200 : 404, {
    'content-type': TYPES[extname(served)] ?? 'application/octet-stream',
  });
  response.end(body);
}

export async function serveStatic(root) {
  const server = createServer((request, response) => {
    try {
      respond(root, request, response);
    } catch (error) {
      response.writeHead(error instanceof URIError ? 400 : 500);
      response.end();
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
