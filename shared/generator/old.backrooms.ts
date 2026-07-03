// Deprecated old fixed-size maze generator.

// export type MazeCell = [number, number, number, boolean];
// export type Maze = MazeCell[][];

// export type TaggedMazeCell = {
//   x: number;
//   y: number;
//   size: number;
//   visited: boolean;
//   walls: Direction[];
// };

// export type TaggedMaze = TaggedMazeCell[][];

// export const draw_maze = (context: CanvasRenderingContext2D, maze: Maze) => {
//   for (const row of maze) {
//     for (const [x, y, width, visited] of row) {
//       context.fillStyle = visited ? WHITE : BLACK;
//       context.fillRect(x, y, width, width);
//     }
//   }
// };

// export const tag_maze_walls = (maze: Maze): TaggedMaze => {
//   const rows = maze.length;
//   const cols = maze[0]?.length ?? 0;

//   return maze.map((row, row_index) =>
//     row.map((cell, col_index) => {
//       const [x, y, size, visited] = cell;
//       const walls: Direction[] = [];

//       const north_blocked = row_index === 0 || !maze[row_index - 1][col_index][3];
//       const south_blocked =
//         row_index === rows - 1 || !maze[row_index + 1][col_index][3];
//       const west_blocked = col_index === 0 || !maze[row_index][col_index - 1][3];
//       const east_blocked = col_index === cols - 1 || !maze[row_index][col_index + 1][3];

//       if (north_blocked) walls.push('n');
//       if (south_blocked) walls.push('s');
//       if (west_blocked) walls.push('w');
//       if (east_blocked) walls.push('e');

//       return { x, y, size, visited, walls };
//     })
//   );
// };

// export const generate_backrooms = (
//   width: number,
//   height: number,
//   overrides: Partial<BackroomsConfig> = {},
// ): Maze => {
//   const config: BackroomsConfig = {
//     ...DEFAULT_CONFIG,
//     ...overrides,
//     screen_width: width,
//     screen_height: height,
//   };

//   const num_cols = Math.floor(width / config.cell_size);
//   const num_rows = Math.floor(height / config.cell_size);

//   const grid: Grid = Array.from({ length: num_rows }, () =>
//     Array.from({ length: num_cols }, () => false)
//   );

//   const rng = create_rng((Math.random() * 4294967296) >>> 0);
//   populate_grid(grid, rng, config);

//   return grid.map((row, row_index) =>
//     row.map((visited, col_index) => {
//       const x = col_index * config.cell_size;
//       const y = row_index * config.cell_size;
//       return [x, y, config.cell_size, visited] as MazeCell;
//     })
//   );
// };

// export const generate_tagged_backrooms = (
//   width: number,
//   height: number,
//   overrides: Partial<BackroomsConfig> = {},
// ): TaggedMaze => {
//   const maze = generate_backrooms(width, height, overrides);
//   return tag_maze_walls(maze);
// };
