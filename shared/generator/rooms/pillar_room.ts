import type { RoomGenerator } from '@shared/types.ts';
import { random_int } from '@shared/lib/random.ts';

export const generate_pillar_rooms_grid: RoomGenerator = (
  grid,
  random,
  config,
) => {
  const num_rows = grid.length;
  const num_cols = grid[0]?.length ?? 0;
  if (num_cols === 0 || num_rows === 0) return;

  for (let index = 0; index < config.num_pillar_rooms; index += 1) {
    if (random() > config.pillar_room_spawn_chance) continue;

    const room_width = random_int(
      random,
      config.pillar_room_width_range[0],
      config.pillar_room_width_range[1],
    );
    const room_height = random_int(
      random,
      config.pillar_room_height_range[0],
      config.pillar_room_height_range[1],
    );

    const x = random_int(random, 0, Math.max(0, num_cols - room_width));
    const y = random_int(random, 0, Math.max(0, num_rows - room_height));

    for (let row = y; row < y + room_height && row < num_rows; row += 1) {
      for (let col = x; col < x + room_width && col < num_cols; col += 1) {
        grid[row][col] = true;
      }
    }

    const pillar_spacing = random_int(
      random,
      config.pillar_spacing_range[0],
      config.pillar_spacing_range[1],
    );

    const is_cross_style_enabled =
      pillar_spacing > 3 &&
      random() < config.pillar_room_cross_style_chance;

    for (
      let row = y;
      row < y + room_height && row < num_rows;
      row += pillar_spacing
    ) {
      for (
        let col = x;
        col < x + room_width && col < num_cols;
        col += pillar_spacing
      ) {
        grid[row][col] = false;
        if (is_cross_style_enabled) {
          if (grid[row + 1]?.[col] !== undefined) grid[row + 1][col] = false;
          if (grid[row - 1]?.[col] !== undefined) grid[row - 1][col] = false;
          if (grid[row][col + 1] !== undefined) grid[row][col + 1] = false;
          if (grid[row][col - 1] !== undefined) grid[row][col - 1] = false;
        }
      }
    }
  }
};
