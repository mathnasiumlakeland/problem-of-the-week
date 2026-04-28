<script lang="ts">
  import { onMount } from 'svelte';

  type Point = readonly [number, number];
  type Pattern = readonly Point[];
  type PatternSet = readonly Pattern[];

  type Props = {
    class?: string;
    ariaLabel?: string;
    cell?: number;
    chance?: number;
    palette?: string[];
    fade?: boolean;
    stepEvery?: number;
    seedPattern?: Pattern | PatternSet | null;
    restartKey?: number;
    hoverSpawn?: boolean;
    hoverBrush?: number;
  };

  type SimulationOptions = {
    cell: number;
    chance: number;
    palette: string[];
    fade: boolean;
    stepEvery: number;
    seedPattern: Pattern | PatternSet | null;
  };

  let {
    class: className = '',
    ariaLabel = '',
    cell = 14,
    chance = 0.12,
    palette = ['rgba(47,179,68,0.78)', 'rgba(155,229,100,0.68)', 'rgba(255,159,28,0.58)'],
    fade = false,
    stepEvery = 7,
    seedPattern = null,
    restartKey = 0,
    hoverSpawn = false,
    hoverBrush = 0
  }: Props = $props();

  let canvas: HTMLCanvasElement;
  let simulation: LifeSimulation | null = null;
  let animationHandle = 0;
  let resizeObserver: ResizeObserver | null = null;
  let resizeFallback: (() => void) | null = null;
  let lastRestartKey = $state(0);

  onMount(() => {
    lastRestartKey = restartKey;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    simulation = new LifeSimulation(canvas, ctx, { cell, chance, palette, fade, stepEvery, seedPattern });
    simulation.resize();

    const tick = () => {
      simulation?.tick();
      animationHandle = window.requestAnimationFrame(tick);
    };

    tick();

    const browserWindow = window;

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => simulation?.resize());
      resizeObserver.observe(canvas);
    } else {
      resizeFallback = () => simulation?.resize();
      browserWindow.addEventListener('resize', resizeFallback);
    }

    const spawnFromPointer = (event: PointerEvent) => {
      simulation?.spawnAtClientPoint(event.clientX, event.clientY, hoverBrush);
    };

    if (hoverSpawn) {
      browserWindow.addEventListener('pointermove', spawnFromPointer, { passive: true });
    }

    return () => {
      window.cancelAnimationFrame(animationHandle);
      resizeObserver?.disconnect();
      if (resizeFallback) window.removeEventListener('resize', resizeFallback);
      if (hoverSpawn) browserWindow.removeEventListener('pointermove', spawnFromPointer);
    };
  });

  $effect(() => {
    if (!simulation || restartKey === lastRestartKey) return;

    lastRestartKey = restartKey;
    simulation.randomize();
    simulation.draw(true);
  });

  class LifeSimulation {
    private rows = 1;
    private cols = 1;
    private grid: number[][] = [];
    private frame = 0;

    private readonly canvas: HTMLCanvasElement;
    private readonly ctx: CanvasRenderingContext2D;
    private readonly cell: number;
    private readonly chance: number;
    private readonly palette: string[];
    private readonly fade: boolean;
    private readonly stepEvery: number;
    private readonly seedPattern: Pattern | PatternSet | null;

    constructor(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, options: SimulationOptions) {
      this.canvas = canvas;
      this.ctx = ctx;
      this.cell = options.cell;
      this.chance = options.chance;
      this.palette = options.palette;
      this.fade = options.fade;
      this.stepEvery = Math.max(1, options.stepEvery);
      this.seedPattern = options.seedPattern;
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      const dpr = window.devicePixelRatio || 1;

      this.canvas.width = Math.floor(width * dpr);
      this.canvas.height = Math.floor(height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      this.cols = Math.max(4, Math.ceil(width / this.cell));
      this.rows = Math.max(4, Math.ceil(height / this.cell));
      this.randomize();
      this.draw(true);
    }

    randomize() {
      this.grid = Array.from({ length: this.rows }, () =>
        Array.from({ length: this.cols }, () => (Math.random() < this.chance ? 1 : 0))
      );

      const patterns = this.normalizePatterns(this.seedPattern);
      if (patterns.length > 0) {
        this.grid = Array.from({ length: this.rows }, () => Array.from({ length: this.cols }, () => 0));
        patterns.forEach((pattern) => this.placePattern(pattern));
      }

      if (this.grid.flat().reduce((a, b) => a + b, 0) < 6) {
        for (let i = 0; i < 7; i += 1) {
          const r = Math.floor(Math.random() * this.rows);
          const c = Math.floor(Math.random() * this.cols);
          this.grid[r][c] = 1;
        }
      }
    }

    private normalizePatterns(input: Pattern | PatternSet | null): Pattern[] {
      if (!input || input.length === 0) return [];

      const first = input[0] as Point | Pattern;
      return Array.isArray(first[0]) ? ([...(input as PatternSet)] as Pattern[]) : [input as Pattern];
    }

    private placePattern(pattern: Pattern) {
      const patternRows = Math.max(...pattern.map(([r]) => r)) + 1;
      const patternCols = Math.max(...pattern.map(([, c]) => c)) + 1;

      if (patternRows > this.rows || patternCols > this.cols) return;

      const originRow = Math.floor(Math.random() * Math.max(1, this.rows - patternRows));
      const originCol = Math.floor(Math.random() * Math.max(1, this.cols - patternCols));

      pattern.forEach(([r, c]) => {
        this.grid[originRow + r][originCol + c] = 1;
      });
    }

    private count(row: number, col: number): number {
      let total = 0;

      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          if (dr === 0 && dc === 0) continue;

          let rr = row + dr;
          let cc = col + dc;

          rr = (rr + this.rows) % this.rows;
          cc = (cc + this.cols) % this.cols;
          total += this.grid[rr][cc];
        }
      }

      return total;
    }

    private step() {
      this.grid = Array.from({ length: this.rows }, (_, r) =>
        Array.from({ length: this.cols }, (_, c) => {
          const neighbors = this.count(r, c);
          if (this.grid[r][c]) return neighbors === 2 || neighbors === 3 ? 1 : 0;
          return neighbors === 3 ? 1 : 0;
        })
      );

      if (this.grid.flat().reduce((a, b) => a + b, 0) < 6) this.randomize();
    }

    spawnAtClientPoint(clientX: number, clientY: number, brush = 0) {
      const rect = this.canvas.getBoundingClientRect();

      if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return;

      const col = Math.floor((clientX - rect.left) / this.cell);
      const row = Math.floor((clientY - rect.top) / this.cell);
      const radius = Math.max(0, Math.floor(brush));
      let changed = false;

      for (let dr = -radius; dr <= radius; dr += 1) {
        for (let dc = -radius; dc <= radius; dc += 1) {
          const rr = row + dr;
          const cc = col + dc;

          if (rr < 0 || rr >= this.rows || cc < 0 || cc >= this.cols) continue;

          this.grid[rr][cc] = 1;
          changed = true;
        }
      }

      if (changed) this.draw();
    }

    draw(clear = false) {
      const width = this.canvas.width / (window.devicePixelRatio || 1);
      const height = this.canvas.height / (window.devicePixelRatio || 1);

      if (clear || !this.fade) this.ctx.clearRect(0, 0, width, height);

      if (this.fade) {
        this.ctx.fillStyle = 'rgba(239,255,244,0.09)';
        this.ctx.fillRect(0, 0, width, height);
      }

      for (let r = 0; r < this.rows; r += 1) {
        for (let c = 0; c < this.cols; c += 1) {
          if (!this.grid[r][c]) continue;

          const color = this.palette[(r + c + this.frame) % this.palette.length];
          const pad = Math.max(2, this.cell * 0.18);
          const x = c * this.cell + pad;
          const y = r * this.cell + pad;
          const size = this.cell - pad * 2;

          this.ctx.fillStyle = color;
          roundedRect(this.ctx, x, y, size, size, Math.max(3, size * 0.35));
          this.ctx.fill();
        }
      }
    }

    tick() {
      this.frame += 1;
      if (this.frame % this.stepEvery === 0) this.step();
      this.draw();
    }
  }

  function roundedRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number
  ) {
    const r = Math.min(radius, width / 2, height / 2);

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }
</script>

<canvas bind:this={canvas} class={className} aria-hidden={ariaLabel ? undefined : 'true'} aria-label={ariaLabel || undefined}></canvas>
