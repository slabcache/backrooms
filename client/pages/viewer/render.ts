import type { CanvasContext, Point } from '@shared/types.ts';
import {
  BACK_WALL_LEFT,
  BACK_WALL_RIGHT,
  CEILING,
  FLOOR,
  FRONT_WALL_LEFT,
  FRONT_WALL_RIGHT,
  SHOW_FRONT_WALLS,
} from '@shared/constants.ts';

const add_quad = (path: Path2D, a: Point, b: Point, c: Point, d: Point) => {
  path.moveTo(a[0], a[1]);
  path.lineTo(b[0], b[1]);
  path.lineTo(c[0], c[1]);
  path.lineTo(d[0], d[1]);
  path.closePath();
};

const fill_and_stroke = (
  context: CanvasContext,
  path: Path2D,
  color: string,
) => {
  context.fillStyle = color;
  context.fill(path);
  context.strokeStyle = color;
  context.stroke(path);
};

export const paint_region = (
  context: CanvasContext,
  gx_min: number,
  gx_max: number,
  gy_min: number,
  gy_max: number,
  origin_x: number,
  origin_y: number,
  half_w: number,
  half_h: number,
  wall_h: number,
  visited_at: (gx: number, gy: number) => boolean,
) => {
  context.lineWidth = 1;
  context.lineJoin = 'round';

  const floors = new Path2D();
  for (let gy = gy_min; gy <= gy_max; gy += 1) {
    for (let gx = gx_min; gx <= gx_max; gx += 1) {
      if (!visited_at(gx, gy)) continue;
      const sx = (gx - gy) * half_w + origin_x;
      const sy = (gx + gy) * half_h + origin_y;
      add_quad(
        floors,
        [sx, sy],
        [sx + half_w, sy + half_h],
        [sx, sy + half_h * 2],
        [sx - half_w, sy + half_h],
      );
    }
  }
  fill_and_stroke(context, floors, FLOOR);

  // Pass 2: raised geometry, per deth-diagonal in painter's order.
  for (let depth = gx_min + gy_min; depth <= gx_max + gy_max; depth += 1) {
    let ceiling: Path2D | null = null;
    let back_left: Path2D | null = null;
    let back_right: Path2D | null = null;
    let front_left: Path2D | null = null;
    let front_right: Path2D | null = null;

    for (let gx = gx_min; gx <= gx_max; gx += 1) {
      const gy = depth - gx;
      if (gy < gy_min || gy > gy_max) continue;

      const sx = (gx - gy) * half_w + origin_x;
      const sy = (gx + gy) * half_h + origin_y;

      const top: Point = [sx, sy];
      const right: Point = [sx + half_w, sy + half_h];
      const bottom: Point = [sx, sy + half_h * 2];
      const left: Point = [sx - half_w, sy + half_h];

      if (!visited_at(gx, gy)) {
        // Unvisited: dark ceiling slab at wall-top height.
        ceiling ??= new Path2D();
        add_quad(
          ceiling,
          [top[0], top[1] - wall_h],
          [right[0], right[1] - wall_h],
          [bottom[0], bottom[1] - wall_h],
          [left[0], left[1] - wall_h],
        );
        continue;
      }

      // n wall: back-right face, rises up from the top -> right edge
      if (!visited_at(gx, gy - 1)) {
        back_right ??= new Path2D();
        add_quad(
          back_right,
          [top[0], top[1] - wall_h],
          [right[0], right[1] - wall_h],
          right,
          top,
        );
      }

      // w wall: back-left face, rises up from the left -> top edge
      if (!visited_at(gx - 1, gy)) {
        back_left ??= new Path2D();
        add_quad(
          back_left,
          [left[0], left[1] - wall_h],
          [top[0], top[1] - wall_h],
          top,
          left,
        );
      }

      if (SHOW_FRONT_WALLS) {
        // s wall: front-left face, rises up from the left -> bottom edge
        if (!visited_at(gx, gy + 1)) {
          front_left ??= new Path2D();
          add_quad(
            front_left,
            [left[0], left[1] - wall_h],
            [bottom[0], bottom[1] - wall_h],
            bottom,
            left,
          );
        }

        // e wall: front-right face, rises up from the bottom -> right edge
        if (!visited_at(gx + 1, gy)) {
          front_right ??= new Path2D();
          add_quad(
            front_right,
            [bottom[0], bottom[1] - wall_h],
            [right[0], right[1] - wall_h],
            right,
            bottom,
          );
        }
      }
    }

    if (ceiling) fill_and_stroke(context, ceiling, CEILING);
    if (back_right) fill_and_stroke(context, back_right, BACK_WALL_RIGHT);
    if (back_left) fill_and_stroke(context, back_left, BACK_WALL_LEFT);
    if (front_left) fill_and_stroke(context, front_left, FRONT_WALL_LEFT);
    if (front_right) fill_and_stroke(context, front_right, FRONT_WALL_RIGHT);
  }
};
