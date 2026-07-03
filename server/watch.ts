import { guard } from '@shared/lib/guard.ts';
import { log, LOG_TYPE } from '@shared/lib/log.ts';
import { start_build, stop_build } from './build.ts';

const signal_reload = () =>
  guard(
    () => fetch('http://localhost:8000/signal-reload', { method: 'POST' }),
    () => {},
  );

const build_and_reload = async () => {
  let failed = false;
  await guard(start_build, (err) => {
    failed = true;
    log(LOG_TYPE.ERROR, `Build failed: ${err.message}`);
  });
  if (!failed) await signal_reload();
};

await Deno.mkdir('./build', { recursive: true });
await Deno.mkdir('./public', { recursive: true });
await build_and_reload();

const watcher = Deno.watchFs([
  './client',
  './server',
  './shared',
  './public',
  './import_map.json',
  './deno.json',
]);

const is_build_artifact = (path: string): boolean =>
  /(^|\/)build(\/|$)/.test(path);

const is_server_runtime_file = (path: string): boolean => {
  return (
    /(^|\/)server(\/|$)/.test(path) ||
    /(^|\/)source\/shared(\/|$)/.test(path) ||
    path.endsWith('import_map.json') ||
    path.endsWith('deno.json')
  );
};

const is_rebuild_target = (path: string): boolean => {
  if (path.endsWith('deno.lock')) return false;

  return [
    '.ts',
    '.tsx',
    '.js',
    '.jsx',
    '.css',
    '.html',
    '.json',
  ].some((ext) => path.endsWith(ext));
};

const cleanup = () => {
  watcher.close();
  stop_build();
  Deno.exit(0);
};

Deno.addSignalListener('SIGINT', cleanup);
Deno.addSignalListener('SIGTERM', cleanup);

for await (const event of watcher) {
  if (!['modify', 'create', 'remove'].includes(event.kind)) continue;

  const relevant_paths = event.paths.filter(
    (p) => !is_build_artifact(p) && is_rebuild_target(p),
  );
  if (relevant_paths.length === 0) continue;

  const server_changed = relevant_paths.some((p) => is_server_runtime_file(p));

  if (server_changed) {
    log(
      LOG_TYPE.INFO,
      'Server/runtime source changed; restarting dev processes',
    );
    cleanup();
  }

  const needs_rebuild = true;

  if (needs_rebuild) {
    log(LOG_TYPE.INFO, `Changed ${relevant_paths.join(', ')}`);
    await build_and_reload();
  }
}
