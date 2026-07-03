import type { Point } from '@shared/types.ts';
import {
  BACKGROUND,
  BITMAP_PAD,
  CACHE_BUDGET_BYTES,
  DIRECT_MODE_MAX_CELLS,
  FLAT_ZOOM,
  ISO_TILE_HEIGHT,
  ISO_TILE_WIDTH,
  MAX_RASTERIZATIONS_PER_FRAME,
  WALL_HEIGHT,
} from '@shared/constants.ts';

import { css } from 'goober';
import { use_effect, use_ref } from '@shared/utills/hooks.ts';
import { create_backrooms_world } from '@shared/generator/backrooms.ts';
import { random_seed } from '@shared/lib/seed.ts';
import { paint_region } from '@pages/viewer/render.ts';

import { attach_viewer_controls } from '@pages/viewer/controls.ts';
import {
  build_viewer_query_url,
  parse_viewer_query_state,
} from '@pages/viewer/query_state.ts';
import { create_bitmap_cache } from '@pages/viewer/bitmap_cache.ts';
import {
  draw_chunk_placeholder,
  pick_zoom_bucket,
  rasterize_detailed_chunk,
  rasterize_flat_chunk,
} from '@pages/viewer/chunk_rasterization.ts';

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 5;

// ---------------------------------------------------------------------------
// Rendering regimes
//
//   zoom < FLAT_ZOOM                    -> flat 1px-per-cell chunk bitmaps
//                                          (walls would be subpixel anyway)
//   many cells visible (mid zooms)      -> detailed chunk bitmaps rasterized
//                                          at a bucketed zoom, composited with
//                                          drawImage
//   few cells visible (zoomed in)       -> direct drawing, batched per
//                                          depth-diagonal
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Region painting
//
// Floors are filled in a single global pass: nothing at ground level ever
// overlaps other ground-level geometry, and raised geometry is always drawn
// after, so it correctly occludes floors behind it.
//
// Raised geometry (walls, ceiling slabs) is batched per depth-diagonal
// (constant gx + gy) and painted in ascending depth. Raised pieces at the
// same depth only ever share edges or vertices, so order within a diagonal
// doesn't matter; overlapping raised pieces always differ in depth (e.g. a
// slab occluding the wall of the cell behind it), which the diagonal order
// resolves. This keeps painter's-algorithm correctness with ~5 fill calls
// per diagonal instead of several per cell.
// ---------------------------------------------------------------------------

export const Page = () => {
  const canvas_ref = use_ref<HTMLCanvasElement>(null);

  use_effect(() => {
    const canvas = canvas_ref.current;
    if (!canvas) return;

    const context = canvas.getContext('2d');
    if (!context) return;

    const {
      world_seed: initial_world_seed,
      initial_x,
      initial_y,
      initial_zoom,
    } = parse_viewer_query_state(
      self.location.search,
      MIN_ZOOM,
      MAX_ZOOM,
      random_seed,
    );

    let world_seed = initial_world_seed;
    let world = create_backrooms_world(world_seed);
    const chunk_cells = world.config.chunk_cells;
    const bitmap_cache = create_bitmap_cache(CACHE_BUDGET_BYTES);

    const camera = { x: 0, y: 0, zoom: initial_zoom };
    let camera_initialized = false;

    let render_queued = false;
    let query_sync_queued = false;

    const sync_query_state = () => {
      if (query_sync_queued) return;
      query_sync_queued = true;
      requestAnimationFrame(() => {
        query_sync_queued = false;

        const next = build_viewer_query_url(self.location, world_seed, camera);
        const current =
          `${self.location.pathname}${self.location.search}${self.location.hash}`;
        if (next !== current) {
          history.replaceState(null, '', next);
        }
      });
    };

    const request_render = () => {
      if (render_queued) return;
      render_queued = true;
      requestAnimationFrame(() => {
        render_queued = false;
        render();
      });
    };

    const render_chunks = (
      grid_x_min: number,
      grid_x_max: number,
      grid_y_min: number,
      grid_y_max: number,
      camera_x: number,
      camera_y: number,
      half_tile_width: number,
      half_tile_height: number,
      zoom: number,
    ) => {
      const chunk_cell_count = chunk_cells;
      const chunk_grid_x_min = Math.floor(grid_x_min / chunk_cell_count);
      const chunk_grid_x_max = Math.floor(grid_x_max / chunk_cell_count);
      const chunk_grid_y_min = Math.floor(grid_y_min / chunk_cell_count);
      const chunk_grid_y_max = Math.floor(grid_y_max / chunk_cell_count);

      const use_flat_level_of_detail = zoom < FLAT_ZOOM;
      const zoom_bucket = use_flat_level_of_detail ? 0 : pick_zoom_bucket(zoom);
      const zoom_scale_from_bucket = use_flat_level_of_detail
        ? 1
        : zoom / zoom_bucket;
      const half_tile_width_at_bucket = (ISO_TILE_WIDTH / 2) * zoom_bucket;
      const wall_height_at_bucket = WALL_HEIGHT * zoom_bucket;

      context.imageSmoothingEnabled = !use_flat_level_of_detail;

      let rasterized_chunk_count = 0;
      let has_deferred_chunk_render = false;

      for (
        let depth = chunk_grid_x_min + chunk_grid_y_min;
        depth <= chunk_grid_x_max + chunk_grid_y_max;
        depth += 1
      ) {
        for (
          let chunk_grid_x = chunk_grid_x_min;
          chunk_grid_x <= chunk_grid_x_max;
          chunk_grid_x += 1
        ) {
          const chunk_grid_y = depth - chunk_grid_x;
          if (
            chunk_grid_y < chunk_grid_y_min || chunk_grid_y > chunk_grid_y_max
          ) continue;

          const base_grid_x = chunk_grid_x * chunk_cell_count;
          const base_grid_y = chunk_grid_y * chunk_cell_count;
          const origin_screen_x =
            (base_grid_x - base_grid_y) * half_tile_width + camera_x;
          const origin_screen_y =
            (base_grid_x + base_grid_y) * half_tile_height + camera_y;

          const cache_key = use_flat_level_of_detail
            ? `${chunk_grid_x},${chunk_grid_y}:flat`
            : `${chunk_grid_x},${chunk_grid_y}:${zoom_bucket}`;

          let cached_bitmap = bitmap_cache.get(cache_key);

          if (!cached_bitmap) {
            if (rasterized_chunk_count >= MAX_RASTERIZATIONS_PER_FRAME) {
              draw_chunk_placeholder(
                context,
                chunk_cell_count,
                origin_screen_x,
                origin_screen_y,
                half_tile_width,
                half_tile_height,
              );
              has_deferred_chunk_render = true;
              continue;
            }
            cached_bitmap = use_flat_level_of_detail
              ? rasterize_flat_chunk(
                world,
                chunk_cell_count,
                chunk_grid_x,
                chunk_grid_y,
              )
              : rasterize_detailed_chunk(
                world,
                chunk_cell_count,
                chunk_grid_x,
                chunk_grid_y,
                zoom_bucket,
              );
            bitmap_cache.put(cache_key, cached_bitmap);
            rasterized_chunk_count += 1;
          }

          if (use_flat_level_of_detail) {
            context.setTransform(
              half_tile_width,
              half_tile_height,
              -half_tile_width,
              half_tile_height,
              origin_screen_x,
              origin_screen_y,
            );
            context.drawImage(
              cached_bitmap.canvas,
              0,
              0,
              chunk_cell_count,
              chunk_cell_count,
            );
            context.setTransform(1, 0, 0, 1, 0, 0);
          } else {
            context.drawImage(
              cached_bitmap.canvas,
              origin_screen_x -
                (chunk_cell_count * half_tile_width_at_bucket + BITMAP_PAD) *
                  zoom_scale_from_bucket,
              origin_screen_y -
                (wall_height_at_bucket + BITMAP_PAD) * zoom_scale_from_bucket,
              cached_bitmap.width * zoom_scale_from_bucket,
              cached_bitmap.height * zoom_scale_from_bucket,
            );
          }
        }
      }

      if (has_deferred_chunk_render) request_render();
    };

    const render = () => {
      const canvas_width = canvas.width;
      const canvas_height = canvas.height;
      if (canvas_width === 0 || canvas_height === 0) return;

      const { x: camera_x, y: camera_y, zoom } = camera;
      const half_tile_width = (ISO_TILE_WIDTH / 2) * zoom;
      const half_tile_height = (ISO_TILE_HEIGHT / 2) * zoom;
      const wall_height = WALL_HEIGHT * zoom;

      context.setTransform(1, 0, 0, 1, 0, 0);
      context.fillStyle = BACKGROUND;
      context.fillRect(0, 0, canvas_width, canvas_height);

      const to_grid = (screen_x: number, screen_y: number): Point => {
        const iso_u = (screen_x - camera_x) / half_tile_width;
        const iso_v = (screen_y - camera_y) / half_tile_height;
        return [(iso_u + iso_v) / 2, (iso_v - iso_u) / 2];
      };

      const corners = [
        to_grid(0, -wall_height),
        to_grid(canvas_width, -wall_height),
        to_grid(0, canvas_height + wall_height),
        to_grid(canvas_width, canvas_height + wall_height),
      ];

      const grid_x_min = Math.floor(Math.min(...corners.map((corner) =>
        corner[0]
      ))) - 2;
      const grid_x_max =
        Math.ceil(Math.max(...corners.map((corner) => corner[0]))) + 2;
      const grid_y_min =
        Math.floor(Math.min(...corners.map((corner) => corner[1]))) - 2;
      const grid_y_max =
        Math.ceil(Math.max(...corners.map((corner) => corner[1]))) + 2;

      const approximate_visible_cell_count =
        ((grid_x_max - grid_x_min + 1) * (grid_y_max - grid_y_min + 1)) / 2;

      if (
        zoom >= FLAT_ZOOM &&
        approximate_visible_cell_count <= DIRECT_MODE_MAX_CELLS
      ) {
        paint_region(
          context,
          grid_x_min,
          grid_x_max,
          grid_y_min,
          grid_y_max,
          camera_x,
          camera_y,
          half_tile_width,
          half_tile_height,
          wall_height,
          world.is_visited,
        );
        return;
      }

      render_chunks(
        grid_x_min,
        grid_x_max,
        grid_y_min,
        grid_y_max,
        camera_x,
        camera_y,
        half_tile_width,
        half_tile_height,
        zoom,
      );
    };

    const update_size = () => {
      canvas.width = Math.max(1, Math.round(self.innerWidth));
      canvas.height = Math.max(1, Math.round(self.innerHeight));

      if (!camera_initialized) {
        camera_initialized = true;
        camera.x = initial_x ?? Math.floor(canvas.width / 2);
        camera.y = initial_y ?? Math.floor(canvas.height * 0.3);
      }

      sync_query_state();
      request_render();
    };

    const detach_controls = attach_viewer_controls(canvas, camera, {
      min_zoom: MIN_ZOOM,
      max_zoom: MAX_ZOOM,
      reset_zoom: 1,
      on_reset_requested: () => {
        world_seed = random_seed();
        world = create_backrooms_world(world_seed);
        bitmap_cache.clear();
      },
      on_camera_change: () => {
        sync_query_state();
        request_render();
      },
    });

    const observer = new ResizeObserver(() => {
      update_size();
    });

    observer.observe(document.documentElement);
    self.addEventListener('resize', update_size);
    update_size();

    return () => {
      self.removeEventListener('resize', update_size);
      detach_controls();
      observer.disconnect();
      bitmap_cache.clear();
    };
  }, []);

  return <canvas ref={canvas_ref} class={classes.canvas} />;
};

const classes = {
  canvas: css`
    width: 100vw;
    height: 100vh;
    display: block;
    background: #101010;
    touch-action: none;
  `,
};
