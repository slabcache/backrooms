import type {
  BackroomsConfig,
  BackroomsWorld,
  Direction,
  Grid,
  Point,
  Random,
} from '@shared/types.ts';
import { DEFAULT_CONFIG } from '@shared/constants.ts';

import { create_random, hash_2d } from '@shared/lib/seed.ts';
import { random_choice, random_int } from '@shared/lib/random.ts';

// ---------------------------------------------------------------------------
// All the custom room generators should go into the GENERATORS array.
// Order of the loading matters. Some generators may override others.
// ---------------------------------------------------------------------------

import { generate_pillar_rooms_grid } from '@shared/generator/rooms/pillar_room.ts';
import { generate_custom_rooms_grid } from '@shared/generator/rooms/custom_room.ts';

const GENERATORS = [
  generate_custom_rooms_grid,
  generate_pillar_rooms_grid,
];

const generate_maze_grid = (
  grid: Grid,
  random: Random,
  config: BackroomsConfig,
) => {
  const rows = grid.length;
  const columns = grid[0]?.length ?? 0;
  if (columns === 0 || rows === 0) return;

  const visited_cells = new Set<string>();
  const total_cells = columns * rows;

  for (let maze_layer = 0; maze_layer < config.num_mazes; maze_layer += 1) {
    const start_x = random_int(random, 0, columns - 1);
    const start_y = random_int(random, 0, rows - 1);
    visited_cells.add(`${start_x},${start_y}`);

    const frontier: Point[] = [[start_x, start_y]];

    while (visited_cells.size / total_cells < config.maze_fill_percentage) {
      if (frontier.length === 0) break;

      const [x, y] = random_choice(random, frontier);
      const frontier_index = frontier.findIndex(([fx, fy]) =>
        fx === x && fy === y
      );
      if (frontier_index >= 0) frontier.splice(frontier_index, 1);

      visited_cells.add(`${x},${y}`);
      grid[y][x] = true;

      const neighbors: Point[] = [];
      if (x > 1 && !visited_cells.has(`${x - 2},${y}`)) {
        neighbors.push([x - 2, y]);
      }
      if (x < columns - 2 && !visited_cells.has(`${x + 2},${y}`)) {
        neighbors.push([x + 2, y]);
      }
      if (y > 1 && !visited_cells.has(`${x},${y - 2}`)) {
        neighbors.push([x, y - 2]);
      }
      if (y < rows - 2 && !visited_cells.has(`${x},${y + 2}`)) {
        neighbors.push([x, y + 2]);
      }

      if (neighbors.length > 0) {
        const [nx, ny] = random_choice(random, neighbors);
        const mid_x = Math.floor((x + nx) / 2);
        const mid_y = Math.floor((y + ny) / 2);

        if (
          random() > config.stop_collision_probability ||
          grid[mid_y][mid_x] === false
        ) {
          frontier.push([nx, ny]);
          grid[mid_y][mid_x] = true;
        }
      }
    }
  }
};

const generate_rooms_grid = (
  grid: Grid,
  random: Random,
  config: BackroomsConfig,
) => {
  const num_rows = grid.length;
  const num_cols = grid[0]?.length ?? 0;
  if (num_cols === 0 || num_rows === 0) return;

  for (let index = 0; index < config.num_rooms; index += 1) {
    if (random() > config.room_spawn_chance) continue;

    const room_width = random_int(
      random,
      config.room_width_range[0],
      config.room_width_range[1],
    );
    const room_height = random_int(
      random,
      config.room_height_range[0],
      config.room_height_range[1],
    );

    const x = random_int(random, 0, Math.max(0, num_cols - room_width));
    const y = random_int(random, 0, Math.max(0, num_rows - room_height));

    for (let row = y; row < y + room_height && row < num_rows; row += 1) {
      for (let col = x; col < x + room_width && col < num_cols; col += 1) {
        grid[row][col] = true;
      }
    }
  }
};

const populate_grid = (grid: Grid, random: Random, config: BackroomsConfig) => {
  generate_maze_grid(grid, random, config);
  generate_rooms_grid(grid, random, config);

  for (const generator of GENERATORS) generator(grid, random, config);
};

const BORDER_SALT_VERTICAL = 0x9afb3c61;
const BORDER_SALT_HORIZONTAL = 0x51e0d2f7;

const carve_border_openings = (
  grid: Grid,
  chunk_x: number,
  chunk_y: number,
  seed: number,
  config: BackroomsConfig,
) => {
  const chunk_cells = config.chunk_cells;

  // East Border (shared with chunk_x + 1)
  const east_random = create_random(
    hash_2d(seed ^ BORDER_SALT_VERTICAL, chunk_x, chunk_y),
  );
  for (let i = 0; i < config.border_openings; i += 1) {
    const row = random_int(east_random, 1, chunk_cells - 2);
    grid[row][chunk_cells - 1] = true;
    grid[row][chunk_cells - 2] = true;
  }

  // West Border (shared with chunk_x - 1, so use east-border id)
  const west_random = create_random(
    hash_2d(seed ^ BORDER_SALT_VERTICAL, chunk_x - 1, chunk_y),
  );
  for (let i = 0; i < config.border_openings; i += 1) {
    const row = random_int(west_random, 1, chunk_cells - 2);
    grid[row][0] = true;
    grid[row][1] = true;
  }

  // South Border (shared with chunk_y + 1)
  const south_random = create_random(
    hash_2d(seed ^ BORDER_SALT_HORIZONTAL, chunk_x, chunk_y),
  );
  for (let i = 0; i < config.border_openings; i += 1) {
    const col = random_int(south_random, 1, chunk_cells - 2);
    grid[chunk_cells - 1][col] = true;
    grid[chunk_cells - 2][col] = true;
  }

  // North Border (shared with chunk_y - 1, use south-border id)
  const north_random = create_random(
    hash_2d(seed ^ BORDER_SALT_HORIZONTAL, chunk_x, chunk_y - 1),
  );
  for (let i = 0; i < config.border_openings; i += 1) {
    const col = random_int(north_random, 1, chunk_cells - 2);
    grid[0][col] = true;
    grid[1][col] = true;
  }
};

export const create_backrooms_world = (
  seed: number,
  overrides: Partial<BackroomsConfig> = {},
): BackroomsWorld => {
  const config: BackroomsConfig = { ...DEFAULT_CONFIG, ...overrides };
  const chunks = new Map<string, Grid>();

  const get_chunk = (chunk_x: number, chunk_y: number): Grid => {
    const key = `${chunk_x},${chunk_y}`;
    const existing = chunks.get(key);
    if (existing) return existing;

    const n = config.chunk_cells;
    const grid: Grid = Array.from(
      { length: n },
      () => Array.from({ length: n }, () => false),
    );

    const random = create_random(hash_2d(seed, chunk_x, chunk_y));
    carve_border_openings(grid, chunk_x, chunk_y, seed, config);
    populate_grid(grid, random, config);

    chunks.set(key, grid);
    return grid;
  };

  const is_visited = (gx: number, gy: number): boolean => {
    const n = config.chunk_cells;
    const chunk_x = Math.floor(gx / n);
    const chunk_y = Math.floor(gy / n);
    const chunk = get_chunk(chunk_x, chunk_y);
    return chunk[gy - chunk_y * n][gx - chunk_x * n];
  };

  const walls_at = (gx: number, gy: number): Direction[] => {
    const walls: Direction[] = [];
    if (!is_visited(gx, gy - 1)) walls.push('n');
    if (!is_visited(gx, gy + 1)) walls.push('s');
    if (!is_visited(gx - 1, gy)) walls.push('w');
    if (!is_visited(gx + 1, gy)) walls.push('e');
    return walls;
  };

  return { config, is_visited, walls_at, get_chunk_grid: get_chunk };
};
