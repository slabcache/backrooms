import { guard } from '@shared/lib/guard.ts';
import { log, LOG_TYPE } from '@shared/lib/log.ts';
import { denoPlugins as plugins } from 'esbuild-deno-loader';

import { build, stop } from 'esbuild';

const entry_point = './client/Client.tsx';
const config_path = Deno.realPathSync('./deno.json');

export const start_build = async () =>
  await guard(async () => {
    console.clear();
    log(LOG_TYPE.INFO, 'Build started');
    await build({
      entryPoints: [entry_point],
      bundle: true,
      outfile: './build/script.js',
      format: 'esm',
      jsx: 'automatic',
      jsxImportSource: 'preact',
      plugins: [...plugins({ configPath: config_path })],
    });
    log(LOG_TYPE.INFO, 'Build complete');
  }, (err) => log(LOG_TYPE.ERROR, err.message));

export const stop_build = () => stop();
