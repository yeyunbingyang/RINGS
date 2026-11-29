import { fileURLToPath } from 'node:url';
import { openWorkspaceStore, workspaceHandler } from './workspace-store.mjs';
import { attachmentHandler } from './attachment-store.mjs';

const workspace = new URL('../apps/client/workspace/', import.meta.url);

export default {
  root: fileURLToPath(workspace),
  base: './',
  cacheDir: fileURLToPath(new URL('../.runtime/vite-workspace/', import.meta.url)),
  build: {
    manifest: true,
    rolldownOptions: {
      input: {
        workspace: fileURLToPath(new URL('index.html', workspace)),
        gantt: fileURLToPath(new URL('gantt.html', workspace)),
      },
    },
  },
  server: { host: '127.0.0.1', port: 18761, strictPort: true },
  plugins: [{
    name: 'rings-workspace-api',
    configureServer(server) {
      const store = openWorkspaceStore();
      server.middlewares.use(attachmentHandler());
      server.middlewares.use(workspaceHandler(store));
      server.httpServer?.once('close', () => store.close());
    },
  }],
};
