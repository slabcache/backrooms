import { guard } from '@shared/lib/guard.ts';
import { log, LOG_TYPE } from '@shared/lib/log.ts';

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

let watcher_process: Deno.ChildProcess | null = null;
let server_process: Deno.ChildProcess | null = null;
let generation = 0;
let restarting = false;
let shutting_down = false;

const spawn_process = (
  name: 'watcher' | 'server',
  args: string[],
): Deno.ChildProcess => {
  log(LOG_TYPE.INFO, `Starting ${name} process`);
  return new Deno.Command('deno', {
    args,
    stdout: 'inherit',
    stderr: 'inherit',
    stdin: 'inherit',
  }).spawn();
};

const spawn_watcher = () =>
  spawn_process('watcher', [
    'run',
    '--allow-net',
    '--allow-read',
    '--allow-write',
    '--allow-env',
    '--allow-run',
    'server/watch.ts',
  ]);

const spawn_server = () =>
  spawn_process('server', [
    'run',
    '--allow-net',
    '--allow-read',
    '--allow-write',
    '--allow-env',
    'server/server.ts',
  ]);

const terminate_process = async (process: Deno.ChildProcess | null) => {
  if (!process) return;

  guard(() => process.kill('SIGTERM'));

  await Promise.race([
    process.status,
    delay(1200),
  ]);

  guard(() => process.kill('SIGKILL'));
};

const attach_monitor = (
  name: 'watcher' | 'server',
  process: Deno.ChildProcess,
  process_generation: number,
) => {
  void process.status.then(async (status) => {
    if (shutting_down || process_generation !== generation) return;

    const exit_type = status.success ? LOG_TYPE.INFO : LOG_TYPE.ERROR;
    log(
      exit_type,
      `${name} exited (code=${status.code}, signal=${status.signal ?? 'none'})`,
    );
    await restart_all(`${name} exited`);
  });
};

const start_all = () => {
  generation += 1;
  const current_generation = generation;

  watcher_process = spawn_watcher();
  server_process = spawn_server();

  attach_monitor('watcher', watcher_process, current_generation);
  attach_monitor('server', server_process, current_generation);
};

const restart_all = async (reason: string) => {
  if (restarting || shutting_down) return;

  restarting = true;
  log(LOG_TYPE.ERROR, `Restarting dev processes: ${reason}`);

  const old_watcher = watcher_process;
  const old_server = server_process;
  watcher_process = null;
  server_process = null;

  await terminate_process(old_watcher);
  await terminate_process(old_server);
  await delay(250);

  start_all();
  restarting = false;
};

const shutdown = async () => {
  if (shutting_down) return;
  shutting_down = true;

  log(LOG_TYPE.INFO, 'Shutting down dev supervisor');
  await terminate_process(watcher_process);
  await terminate_process(server_process);
  Deno.exit(0);
};

Deno.addSignalListener('SIGINT', () => {
  void shutdown();
});
Deno.addSignalListener('SIGTERM', () => {
  void shutdown();
});

start_all();

await new Promise<void>(() => {
  // Keep supervisor alive while child processes run.
});
