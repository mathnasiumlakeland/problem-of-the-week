export type Cell = 0 | 1;
export type LifeGrid = Cell[][];

export type LifePuzzle = {
  name: string;
  rows: string[];
  note: string;
};

export const puzzles: LifePuzzle[] = [
  {
    name: 'Sprout Signal',
    rows: ['010', '110', '010'],
    note: 'A compact seed that grows by symmetry.'
  },
  {
    name: 'Bee Garden',
    rows: ['00100', '01110', '11000', '01000', '00000'],
    note: 'Pollinators love careful neighbor counts.'
  },
  {
    name: 'Compost Corner',
    rows: ['1100', '1100', '0011', '0010'],
    note: 'Two living clusters are close enough to interact.'
  },
  {
    name: 'River Stones',
    rows: ['01010', '00100', '01010', '00000', '00100'],
    note: 'Scattered cells can still create a surprising next step.'
  },
  {
    name: 'Seedling Line',
    rows: ['0000', '1110', '0000', '0000'],
    note: 'A classic oscillator hidden in a tiny patch.'
  },
  {
    name: 'Forest Gate',
    rows: ['0110', '1001', '1001', '0110'],
    note: 'A ring with breathing room around it.'
  },
  {
    name: 'Solar Patch',
    rows: ['10001', '01010', '00100', '01010', '10001'],
    note: 'The diagonal energy makes several empty spaces worth checking.'
  },
  {
    name: 'Tiny Glider',
    rows: ['010', '001', '111'],
    note: 'This famous little traveler takes its first step.'
  }
];

export function parseRows(rows: string[]): LifeGrid {
  return rows.map((row) => [...row].map((char) => (char === '1' ? 1 : 0)) as Cell[]);
}

export function blankGrid(size: number): LifeGrid {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => 0 as Cell));
}

export function cloneGrid(grid: LifeGrid): LifeGrid {
  return grid.map((row) => [...row]) as LifeGrid;
}

export function countNeighbors(grid: LifeGrid, row: number, col: number): number {
  let total = 0;

  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;

      const rr = row + dr;
      const cc = col + dc;

      if (rr >= 0 && rr < grid.length && cc >= 0 && cc < grid[0].length) {
        total += grid[rr][cc];
      }
    }
  }

  return total;
}

export function nextGeneration(grid: LifeGrid): LifeGrid {
  return grid.map((row, r) =>
    row.map((cell, c) => {
      const neighbors = countNeighbors(grid, r, c);
      if (cell === 1) return neighbors === 2 || neighbors === 3 ? 1 : 0;
      return neighbors === 3 ? 1 : 0;
    }) as Cell[]
  );
}

export function gridsEqual(a: LifeGrid, b: LifeGrid): boolean {
  if (a.length !== b.length || a[0]?.length !== b[0]?.length) return false;

  return a.every((row, r) => row.every((cell, c) => cell === b[r][c]));
}

export function countDifferences(a: LifeGrid, b: LifeGrid): number {
  let misses = 0;

  for (let r = 0; r < a.length; r += 1) {
    for (let c = 0; c < a[r].length; c += 1) {
      if (a[r][c] !== b[r][c]) misses += 1;
    }
  }

  return misses;
}

export function sumGrid(grid: LifeGrid): number {
  return grid.reduce<number>((total, row) => total + row.reduce<number>((rowTotal, cell) => rowTotal + cell, 0), 0);
}

export function shuffle<T>(items: T[]): T[] {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}
