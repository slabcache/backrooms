import type { BackroomsConfig } from '@shared/types.ts';

export const FLAT_ZOOM = 0.14;
export const DIRECT_MODE_MAX_CELLS = 4000;

export const SHOW_FRONT_WALLS = false;

export const ZOOM_BUCKETS = [0.15, 0.25, 0.4, 0.65, 1, 1.35];

export const CACHE_BUDGET_BYTES = 96 * 1024 * 1024;
export const BITMAP_PAD = 1;
export const MAX_RASTERIZATIONS_PER_FRAME = 8;

export const ISO_TILE_WIDTH = 34;
export const ISO_TILE_HEIGHT = 18;
export const WALL_HEIGHT = 22;

export const FRONT_WALL_RIGHT = '#595959';
export const FRONT_WALL_LEFT = '#4b4b4b';
export const BACK_WALL_LEFT = '#d9c860';
export const BACK_WALL_RIGHT = '#c2b24e';
export const CEILING = '#1d1d1d';
export const FLOOR = '#e6dc9a';
export const BACKGROUND = '#111111';

export const DEFAULT_CONFIG: BackroomsConfig = {
  screen_width: 2560,
  screen_height: 1440,
  cell_size: 8,
  maze_fill_percentage: 0.8,
  num_mazes: 90,
  stop_collision_probability: 0.5,

  num_rooms: 1,
  room_spawn_chance: 0.1,
  room_width_range: [3, 12],
  room_height_range: [3, 12],

  num_pillar_rooms: 1,
  pillar_room_spawn_chance: 0.01,
  pillar_room_width_range: [16, 48],
  pillar_room_height_range: [16, 48],
  pillar_room_cross_style_chance: 0.3,
  pillar_spacing_range: [2, 9],

  num_custom_rooms: 1,
  custom_room_spawn_chance: 0.2,
  min_num_sides: 2,
  max_num_sides: 8,
  min_custom_room_radius: 3,
  max_custom_room_radius: 10,

  chunk_cells: 48,
  border_openings: 32,
};

export const WHITE = 'rgb(255,255,255)';
export const BLACK = 'rgb(0,0,0)';
