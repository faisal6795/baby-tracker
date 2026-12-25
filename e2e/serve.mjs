// Serves a folder of plain files for the tests, like Firebase Hosting does. Change `dir` on what comes back to publish another version.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };

export async function serve(port, dir) {
  const site = { dir }, server = createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    response.setHeader('Cache-Control', 'no-cache');
    if (path === '/favicon.ico') return response.writeHead(204).end(); // asked for by the browser, not the app
    try {
      const body = await readFile(join(site.dir, path === '/' ? 'index.html' : path));
      response.setHeader('Content-Type', TYPES[extname(path) || '.html'] ?? 'application/octet-stream');
      response.end(body);
    } catch { response.writeHead(404).end('Not found'); }
  });
  await new Promise((done, failed) => server.once('error', failed).listen(port, '127.0.0.1', done)); // port 0: any free one
  site.port = server.address().port;
  site.close = () => { server.closeAllConnections(); server.close(); };
  return site;
}

if (import.meta.main) await serve(process.env.E2E_PORT, resolve(process.env.APP_DIR));
