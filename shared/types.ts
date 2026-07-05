export type CanvasContext =
  | CanvasRenderingContext2D
  | OffscreenCanvasRenderingContext2D;

export type Point = [number, number];
export type IntegerRange = readonly [number, number];

export type Surface = {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  context: CanvasContext;
};

export type Direction = 'n' | 's' | 'w' | 'e';

export type Random = () => number;
export type Grid = boolean[][];

export type BackroomsWorld = {
  config: BackroomsConfig;
  is_visited: (gx: number, gy: number) => boolean;
  walls_at: (gx: number, gy: number) => Direction[];
  get_chunk_grid: (
    chunk_x: number,
    chunk_y: number,
  ) => readonly (readonly boolean[])[];
};

export type BackroomsConfig = {
  screen_width: number;
  screen_height: number;
  cell_size: number;
  maze_fill_percentage: number;
  num_mazes: number;
  stop_collision_probability: number;
  num_rooms: number;
  room_spawn_chance: number;
  room_width_range: IntegerRange;
  room_height_range: IntegerRange;
  num_pillar_rooms: number;
  pillar_room_spawn_chance: number;
  pillar_room_width_range: IntegerRange;
  pillar_room_height_range: IntegerRange;
  pillar_room_cross_style_chance: number,
  pillar_spacing_range: IntegerRange;
  num_custom_rooms: number;
  custom_room_spawn_chance: number;
  min_num_sides: number;
  max_num_sides: number;
  min_custom_room_radius: number;
  max_custom_room_radius: number;
  chunk_cells: number;
  border_openings: number;
};

export type RoomGenerator = (
  grid: Grid,
  random: Random,
  config: BackroomsConfig,
) => void;

export type ViewerCamera = {
  x: number;
  y: number;
  zoom: number;
};

export type ViewerControlsOptions = {
  min_zoom: number;
  max_zoom: number;
  on_camera_change: () => void;
  reset_zoom: number;
  on_reset_requested: () => void;
};

export type ViewerQueryInit = {
  world_seed: number;
  initial_x: number | undefined;
  initial_y: number | undefined;
  initial_zoom: number;
};

export type BitmapEntry = {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  width: number;
  height: number;
  bytes: number;
};

export type BitmapCache = {
  get: (key: string) => BitmapEntry | undefined;
  put: (key: string, entry: BitmapEntry) => void;
  clear: () => void;
};
