export type Cell = { row: number; col: number };
export type Maze = {
  grid: number[][];
  rows: number;
  cols: number;
  start: Cell;
  key: Cell;
  exit: Cell;
};

const DIRECTIONS = [
  { row: -2, col: 0 },
  { row: 0, col: 2 },
  { row: 2, col: 0 },
  { row: 0, col: -2 },
];

export function createMaze(level: number): Maze {
  const rows = Math.min(15 + Math.floor((level - 1) / 2) * 2, 25);
  const cols = Math.min(15 + Math.floor((level - 1) / 2) * 2, 25);
  const grid = Array.from({ length: rows }, () => Array(cols).fill(1));
  const start = { row: 1, col: 1 };
  const stack: Cell[] = [start];
  grid[start.row][start.col] = 0;

  while (stack.length) {
    const current = stack[stack.length - 1];
    const options = DIRECTIONS
      .map((direction) => ({
        row: current.row + direction.row,
        col: current.col + direction.col,
      }))
      .filter((next) =>
        next.row > 0 && next.row < rows - 1 &&
        next.col > 0 && next.col < cols - 1 &&
        grid[next.row][next.col] === 1,
      );

    if (!options.length) {
      stack.pop();
      continue;
    }

    const next = options[Math.floor(Math.random() * options.length)];
    grid[current.row + (next.row - current.row) / 2][current.col + (next.col - current.col) / 2] = 0;
    grid[next.row][next.col] = 0;
    stack.push(next);
  }

  const reachable: Cell[] = [];
  const visited = new Set<string>();
  const queue: Cell[] = [start];
  visited.add('1,1');
  while (queue.length) {
    const current = queue.shift()!;
    reachable.push(current);
    for (const d of [{ row: -1, col: 0 }, { row: 1, col: 0 }, { row: 0, col: -1 }, { row: 0, col: 1 }]) {
      const row = current.row + d.row;
      const col = current.col + d.col;
      const id = row + ',' + col;
      if (row > 0 && row < rows - 1 && col > 0 && col < cols - 1 && grid[row][col] === 0 && !visited.has(id)) {
        visited.add(id);
        queue.push({ row, col });
      }
    }
  }

  const exit = reachable.reduce((best, cell) =>
    Math.abs(cell.row - start.row) + Math.abs(cell.col - start.col) >
    Math.abs(best.row - start.row) + Math.abs(best.col - start.col) ? cell : best, start);
  const key = reachable.reduce((best, cell) => {
    const distance = Math.abs(cell.row - start.row) + Math.abs(cell.col - start.col);
    const bestDistance = Math.abs(best.row - start.row) + Math.abs(best.col - start.col);
    return distance > bestDistance && (cell.row !== exit.row || cell.col !== exit.col) ? cell : best;
  }, start);

  return { grid, rows, cols, start, key, exit };
}

export function cellIsWall(maze: Maze, row: number, col: number) {
  return row < 0 || col < 0 || row >= maze.rows || col >= maze.cols || maze.grid[row][col] === 1;
}

export function cellKey(cell: Cell) {
  return cell.row + ',' + cell.col;
}