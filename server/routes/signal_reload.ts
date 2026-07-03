import type { Handler } from 'http-server';

import { guard } from '@shared/lib/guard.ts';
import { reload_clients } from '@server/server.ts';

const encoder = new TextEncoder();

export const handler: Handler = ({ respond }) => {
  for (const controller of reload_clients) {
    guard(
      () => controller.enqueue(encoder.encode('data: reload\n\n')),
      () => reload_clients.delete(controller),
    );
  }
  respond(new Response(null, { status: 204 }));
};
