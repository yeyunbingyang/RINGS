import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { prepareWorkspace } from './prepare-workspace.mjs';
import { createServer } from 'node:http';
import { openWorkspaceStore, workspaceHandler } from './workspace-store.mjs';
import { attachmentHandler } from './attachment-store.mjs';

const [host, portArgument] = process.argv.slice(2);
const port = Number(portArgument);
if (host !== '127.0.0.1' || !Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('RINGS 需要使用 127.0.0.1 和有效的监听端口。');
}

const origin = `http://${host}:${port}`;
let frontend;
try {
  frontend = prepareWorkspace();
} catch (error) {
  console.error(`[构建] ${error.message}`);
  process.exit(1);
}

const workspacePage = readFileSync(join(frontend, 'index.html'));
const pages = new Map([
  ['/', workspacePage],
  ['/index.html', workspacePage],
  ['/gantt.html', readFileSync(join(frontend, 'gantt.html'))],
]);
const assetTypes = {
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};
const store = openWorkspaceStore();
const workspaceApi = workspaceHandler(store);
const attachmentApi = attachmentHandler();

function send(response, status, type, body) {
  response.writeHead(status, {
    'Content-Type': type.startsWith('text/') ? `${type}; charset=utf-8` : type,
    'Cache-Control': 'no-store',
    'Content-Security-Policy': "frame-ancestors 'self' http://127.0.0.1:* tauri://localhost http://tauri.localhost https://tauri.localhost",
  });
  response.end(body);
}

const server = createServer((request, response) => {
  const start = performance.now();
  const pathname = request.url.split('?')[0];
  response.on('finish', () => {
    console.log(`[请求] ${new Date().toISOString()} ${request.method} ${pathname} → ${response.statusCode} · ${(performance.now() - start).toFixed(1)} ms`);
  });

  if (request.headers.host !== `${host}:${port}`) {
    send(response, 403, 'text/plain', '无效的访问地址');
  } else if (pathname.startsWith('/api/attachments/')) {
    void attachmentApi(request, response, () => send(response, 404, 'text/plain', '附件接口不存在'));
  } else if (pathname === '/api/workspace' || pathname === '/api/workspace/import-backup') {
    void workspaceApi(request, response, () => {});
  } else if (request.method === 'GET' && pathname === '/health') {
    send(response, 200, 'text/plain', 'OK');
  } else if (request.method === 'GET' && pages.has(pathname)) {
    send(response, 200, 'text/html', pages.get(pathname));
  } else if (request.method === 'GET' && /^\/assets\/[A-Za-z0-9_-]+\.[a-z0-9]+$/.test(pathname)) {
    const type = assetTypes[extname(pathname)];
    if (type) {
      try {
        send(response, 200, type, readFileSync(join(frontend, pathname.slice(1))));
        return;
      } catch (error) {
        if (error.code !== 'ENOENT') {
          console.error(`[前端] ${error.message}`);
          send(response, 500, 'text/plain', '无法读取前端文件');
          return;
        }
      }
    }
    send(response, 404, 'text/plain', '前端文件不存在');
  } else if (request.method === 'POST' && pathname === '/shutdown') {
    if (request.headers.origin !== origin) {
      send(response, 403, 'text/plain', '无效的请求来源');
      return;
    }
    response.once('finish', () => {
      server.close();
      server.closeIdleConnections();
    });
    send(response, 200, 'text/plain', '服务已退出');
  } else {
    send(response, 404, 'text/plain', '页面不存在');
  }
});

server.once('close', () => store.close());
server.once('error', error => {
  console.error(error.message);
  store.close();
  process.exitCode = ['EACCES', 'EADDRINUSE'].includes(error.code) ? 98 : 1;
});
server.listen(port, host, () => console.log(`[服务] RINGS 已就绪，${origin}/`));
