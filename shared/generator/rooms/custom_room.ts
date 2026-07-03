import type { Point, RoomGenerator } from '@shared/types.ts';
import { random_int } from '@shared/lib/random.ts';

export const generate_custom_rooms_grid: RoomGenerator = (
  grid,
  random,
  config,
) => {
  const num_rows = grid.length;
  const num_cols = grid[0]?.length ?? 0;
  if (num_cols === 0 || num_rows === 0) return;

  for (let index = 0; index < config.num_custom_rooms; index += 1) {
    if (random() > config.custom_room_spawn_chance) continue;

    const num_sides = random_int(
      random,
      config.min_num_sides,
      config.max_num_sides,
    );
    const room_radius = random_int(
      random,
      config.min_custom_room_radius,
      config.max_custom_room_radius,
    );

    const x = random_int(
      random,
      room_radius * 2,
      Math.max(room_radius * 2, num_cols - room_radius * 2),
    );
    const y = random_int(
      random,
      room_radius * 2,
      Math.max(room_radius * 2, num_rows - room_radius * 2),
    );

    const vertices: Point[] = [];
    const angle_step = (Math.PI * 2) / num_sides;

    for (let side = 0; side < num_sides; side += 1) {
      const angle = side * angle_step;
      const vertex_x = Math.floor(x + room_radius * Math.cos(angle));
      const vertex_y = Math.floor(y + room_radius * Math.sin(angle));
      vertices.push([vertex_x, vertex_y]);
    }

    const start_row = clamp_cell(y - room_radius, 0, num_rows - 1);
    const end_row = clamp_cell(y + room_radius, 0, num_rows - 1);
    const start_col = clamp_cell(x - room_radius, 0, num_cols - 1);
    const end_col = clamp_cell(x + room_radius, 0, num_cols - 1);

    for (let row = start_row; row <= end_row; row += 1) {
      for (let col = start_col; col <= end_col; col += 1) {
        if (is_inside_custom_room(col, row, vertices)) {
          grid[row][col] = true;
        }
      }
    }
  }
};

const is_inside_custom_room = (
  x: number,
  y: number,
  vertices: Point[],
): boolean => {
  const num_vertices = vertices.length;
  let inside = false;

  for (let i = 0; i < num_vertices; i += 1) {
    const j = (i + 1) % num_vertices;
    const [x1, y1] = vertices[i];
    const [x2, y2] = vertices[j];

    const intersects = (y1 > y) !== (y2 > y) &&
      x < ((x2 - x1) * (y - y1)) / ((y2 - y1) || 1e-9) + x1;

    if (intersects) inside = !inside;
  }

  return inside;
};

const clamp_cell = (value: number, min: number, max: number): number => {
  return Math.max(min, Math.min(max, value));
};
