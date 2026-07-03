import { log, LOG_TYPE } from '@shared/lib/log.ts';

import { handler as reload_handler } from '@routes/reload.ts';
import { handler as signal_reload_handler } from '@routes/signal_reload.ts';

import { file, serve, Server } from 'http-server';

const port = 8000;
const server = new Server();

export const reload_clients = new Set<ReadableStreamDefaultController>();

// Server-Side refresh event
server.get('/reload', reload_handler);
server.post('/signal-reload', signal_reload_handler);

// Static servers
server.get('/build/*', serve('./build'));
server.get('/public/*', serve('./public'));

server.get('/*', async ({ respond }) => {
  respond(await file('./public/main.html'));
});

log(LOG_TYPE.INFO, `Listening on http://localhost:${port}`);
server.listen({ port });
