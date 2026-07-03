import type { ViewerCamera, ViewerQueryInit } from '@shared/types.ts';

const parse_number = (
  value: string | null,
): number | undefined => {
  if (value === null) return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return undefined;
  return parsed;
};

export const parse_viewer_query_state = (
  search: string,
  min_zoom: number,
  max_zoom: number,
  make_random_seed: () => number,
): ViewerQueryInit => {
  const query = new URLSearchParams(search);
  const seed_parameter = parse_number(query.get('seed'));
  const zoom_parameter = parse_number(query.get('zoom'));

  return {
    world_seed: seed_parameter === undefined
      ? make_random_seed()
      : Math.trunc(seed_parameter),
    initial_x: parse_number(query.get('x')),
    initial_y: parse_number(query.get('y')),
    initial_zoom: zoom_parameter === undefined
      ? 1
      : Math.min(max_zoom, Math.max(min_zoom, zoom_parameter)),
  };
};

const format_zoom = (zoom: number): string => {
  return zoom.toFixed(4).replace(/\.0+$|(?<=\.[0-9]*?)0+$/u, '');
};

export const build_viewer_query_url = (
  location: Location,
  world_seed: number,
  camera: ViewerCamera,
): string => {
  const next_query = new URLSearchParams(location.search);
  next_query.set('seed', String(world_seed));
  next_query.set('x', String(Math.round(camera.x)));
  next_query.set('y', String(Math.round(camera.y)));
  next_query.set('zoom', format_zoom(camera.zoom));
  return `${location.pathname}?${next_query.toString()}${location.hash}`;
};
