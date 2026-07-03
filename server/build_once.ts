import { start_build, stop_build } from './build.ts';

await Deno.mkdir('./build', { recursive: true });
await start_build();
stop_build();
