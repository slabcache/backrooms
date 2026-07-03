import type { BackroomsWorld, BitmapEntry, Surface } from '@shared/types.ts';
import {
  BITMAP_PAD,
  CEILING,
  ISO_TILE_HEIGHT,
  ISO_TILE_WIDTH,
  WALL_HEIGHT,
  ZOOM_BUCKETS,
} from '@shared/constants.ts';
import { paint_region } from '@pages/viewer/render.ts';

const floor_color_rgb: readonly [number, number, number] = [0xe6, 0xdc, 0x9a];
const ceiling_color_rgb: readonly [number, number, number] = [0x1d, 0x1d, 0x1d];

const create_surface = (width: number, height: number): Surface => {
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext('2d');
    if (context) return { canvas, context };
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2d context unavailable');
  return { canvas, context };
};

export const pick_zoom_bucket = (zoom: number): number => {
  let selected_bucket = ZOOM_BUCKETS[0];
  for (const candidate_bucket of ZOOM_BUCKETS) {
    if (candidate_bucket <= zoom) selected_bucket = candidate_bucket;
  }
  return selected_bucket;
};

export const draw_chunk_placeholder = (
  context: CanvasRenderingContext2D,
  chunk_cell_count: number,
  origin_screen_x: number,
  origin_screen_y: number,
  half_tile_width: number,
  half_tile_height: number,
): void => {
  context.beginPath();
  context.moveTo(origin_screen_x, origin_screen_y);
  context.lineTo(
    origin_screen_x + chunk_cell_count * half_tile_width,
    origin_screen_y + chunk_cell_count * half_tile_height,
  );
  context.lineTo(
    origin_screen_x,
    origin_screen_y + 2 * chunk_cell_count * half_tile_height,
  );
  context.lineTo(
    origin_screen_x - chunk_cell_count * half_tile_width,
    origin_screen_y + chunk_cell_count * half_tile_height,
  );
  context.closePath();
  context.fillStyle = CEILING;
  context.fill();
};

export const rasterize_flat_chunk = (
  world: BackroomsWorld,
  chunk_cell_count: number,
  chunk_grid_x: number,
  chunk_grid_y: number,
): BitmapEntry => {
  const grid = world.get_chunk_grid(chunk_grid_x, chunk_grid_y);
  const surface = create_surface(chunk_cell_count, chunk_cell_count);
  const image_data = surface.context.createImageData(
    chunk_cell_count,
    chunk_cell_count,
  );
  const data = image_data.data;

  for (
    let local_grid_y = 0;
    local_grid_y < chunk_cell_count;
    local_grid_y += 1
  ) {
    const row = grid[local_grid_y];
    for (
      let local_grid_x = 0;
      local_grid_x < chunk_cell_count;
      local_grid_x += 1
    ) {
      const pixel_offset = (local_grid_y * chunk_cell_count + local_grid_x) * 4;
      const red_green_blue = row[local_grid_x]
        ? floor_color_rgb
        : ceiling_color_rgb;
      data[pixel_offset] = red_green_blue[0];
      data[pixel_offset + 1] = red_green_blue[1];
      data[pixel_offset + 2] = red_green_blue[2];
      data[pixel_offset + 3] = 255;
    }
  }

  surface.context.putImageData(image_data, 0, 0);
  return {
    canvas: surface.canvas,
    width: chunk_cell_count,
    height: chunk_cell_count,
    bytes: chunk_cell_count * chunk_cell_count * 4,
  };
};

export const rasterize_detailed_chunk = (
  world: BackroomsWorld,
  chunk_cell_count: number,
  chunk_grid_x: number,
  chunk_grid_y: number,
  zoom_bucket: number,
): BitmapEntry => {
  const half_tile_width = (ISO_TILE_WIDTH / 2) * zoom_bucket;
  const half_tile_height = (ISO_TILE_HEIGHT / 2) * zoom_bucket;
  const wall_height = WALL_HEIGHT * zoom_bucket;

  const bitmap_width =
    Math.ceil(chunk_cell_count * ISO_TILE_WIDTH * zoom_bucket) +
    BITMAP_PAD * 2;
  const bitmap_height =
    Math.ceil(chunk_cell_count * ISO_TILE_HEIGHT * zoom_bucket + wall_height) +
    BITMAP_PAD * 2;
  const origin_x = chunk_cell_count * half_tile_width + BITMAP_PAD;
  const origin_y = wall_height + BITMAP_PAD;

  const grid = world.get_chunk_grid(chunk_grid_x, chunk_grid_y);
  const base_grid_x = chunk_grid_x * chunk_cell_count;
  const base_grid_y = chunk_grid_y * chunk_cell_count;

  const visited_at = (local_grid_x: number, local_grid_y: number): boolean => {
    if (
      local_grid_x >= 0 &&
      local_grid_x < chunk_cell_count &&
      local_grid_y >= 0 &&
      local_grid_y < chunk_cell_count
    ) return grid[local_grid_y][local_grid_x];

    return world.is_visited(
      base_grid_x + local_grid_x,
      base_grid_y + local_grid_y,
    );
  };

  const surface = create_surface(bitmap_width, bitmap_height);

  paint_region(
    surface.context,
    0,
    chunk_cell_count - 1,
    0,
    chunk_cell_count - 1,
    origin_x,
    origin_y,
    half_tile_width,
    half_tile_height,
    wall_height,
    visited_at,
  );

  return {
    canvas: surface.canvas,
    width: bitmap_width,
    height: bitmap_height,
    bytes: bitmap_width * bitmap_height * 4,
  };
};
