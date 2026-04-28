<script lang="ts">
  import { resolve } from '$app/paths';
  import { onMount } from 'svelte';
  import LifeCanvas from '$lib/components/LifeCanvas.svelte';
  import {
    blankGrid,
    cloneGrid,
    countDifferences,
    countNeighbors,
    gridsEqual,
    nextGeneration,
    parseRows,
    puzzles,
    shuffle,
    sumGrid,
    type LifeGrid
  } from '$lib/game-of-life';

  type StatusType = '' | 'success' | 'error' | 'reveal';

  const storageKey = 'mathnasiumEarthWeekLifeBest';
  const initialSeed = parseRows(puzzles[0].rows);

  const glider = [
    [0, 1],
    [1, 2],
    [2, 0],
    [2, 1],
    [2, 2]
  ] as const;

  const blinker = [
    [0, 1],
    [1, 1],
    [2, 1]
  ] as const;

  const beacon = [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
    [2, 2],
    [2, 3],
    [3, 2],
    [3, 3]
  ] as const;

  let puzzleOrder = $state(puzzles.map((_, index) => index));
  let orderPosition = $state(0);
  let currentIndex = $state(0);
  let seed = $state<LifeGrid>(initialSeed);
  let guess = $state<LifeGrid>(blankGrid(initialSeed.length));
  let hintMode = $state(false);
  let checkedOnce = $state(false);
  let solvedThisPuzzle = $state(false);
  let revealedThisPuzzle = $state(false);
  let showRevealAnimation = $state(false);
  let score = $state(0);
  let streak = $state(0);
  let best = $state(0);
  let soilRestartKey = $state(0);
  let patchRestartKey = $state(0);
  let showDecorativeCanvases = $state(false);
  let status = $state<{ message: string; type: StatusType }>({
    message: 'Start by counting the neighbors around each square.',
    type: ''
  });
  let inspectorMessage = $state(
    `${puzzles[0].name}: ${puzzles[0].note} Tap a seed square to inspect its neighbor count and fate.`
  );

  let next = $derived(nextGeneration(seed));
  let currentPuzzle = $derived(puzzles[currentIndex]);
  let seedSize = $derived(seed.length);
  let gridStyle = $derived(
    `--n: ${seedSize}; --grid-target: ${seedSize * 48 + Math.max(0, seedSize - 1) * 7 + 20}px;`
  );
  let roundLabel = $derived(`Seed ${orderPosition + 1} of ${puzzles.length}`);
  let statusClasses = $derived(
    [
      'status mt-3 rounded-2xl border px-4 py-3 text-sm font-extrabold leading-snug sm:mt-4 sm:px-5 sm:py-4 sm:text-base',
      status.type === 'success'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
        : status.type === 'error'
          ? 'border-rose-200 bg-rose-50 text-rose-900'
          : status.type === 'reveal'
            ? 'border-amber-200 bg-amber-50 text-amber-950'
            : 'border-emerald-100 bg-emerald-50/75 text-emerald-950'
    ].join(' ')
  );

  onMount(() => {
    best = readBestScore();
    puzzleOrder = shuffle(puzzles.map((_, index) => index));
    orderPosition = 0;
    loadPuzzle(puzzleOrder[0]);

    const decorativeCanvasQuery = window.matchMedia('(min-width: 640px)');
    const syncDecorativeCanvases = () => {
      showDecorativeCanvases = decorativeCanvasQuery.matches;
    };

    syncDecorativeCanvases();
    decorativeCanvasQuery.addEventListener('change', syncDecorativeCanvases);

    return () => decorativeCanvasQuery.removeEventListener('change', syncDecorativeCanvases);
  });

  function readBestScore(): number {
    try {
      return Number(window.localStorage.getItem(storageKey) || '0');
    } catch {
      return 0;
    }
  }

  function saveBestScore(value: number) {
    try {
      window.localStorage.setItem(storageKey, String(value));
    } catch {
      // Some school browsers block storage for local files. The puzzle still works without saving.
    }
  }

  function loadPuzzle(index = currentIndex) {
    currentIndex = index;
    const puzzle = puzzles[currentIndex];

    seed = parseRows(puzzle.rows);
    guess = blankGrid(seed.length);
    checkedOnce = false;
    solvedThisPuzzle = false;
    revealedThisPuzzle = false;
    showRevealAnimation = false;
    inspectorMessage = `${puzzle.name}: ${puzzle.note} Tap a seed square to inspect its neighbor count and fate.`;
    setStatus('Start by counting the neighbors around each square.');
  }

  function setStatus(message: string, type: StatusType = '') {
    status = { message, type };
  }

  function inspectCell(row: number, col: number) {
    const alive = seed[row][col] === 1;
    const neighbors = countNeighbors(seed, row, col);
    const willLive = next[row][col] === 1;
    let explanation = '';

    if (alive && willLive) explanation = 'It survives because it has 2 or 3 neighbors.';
    else if (alive && !willLive) explanation = neighbors < 2 ? 'It fades from loneliness.' : 'It fades from crowding.';
    else if (!alive && willLive) explanation = 'It is born because exactly 3 neighbors touch it.';
    else explanation = 'It stays empty because it does not have exactly 3 neighbors.';

    inspectorMessage = `Row ${row + 1}, column ${col + 1}: ${alive ? 'Alive' : 'Empty'} now, with ${neighbors} living neighbor${neighbors === 1 ? '' : 's'}. Next step: ${willLive ? 'alive' : 'empty'}. ${explanation}`;
  }

  function toggleGuess(row: number, col: number) {
    guess[row][col] = guess[row][col] ? 0 : 1;
    checkedOnce = false;
    showRevealAnimation = false;
    const placed = sumGrid(guess);
    setStatus(`${placed} leaf${placed === 1 ? '' : 's'} placed. Check when your next state is ready.`);
  }

  function checkAnswer() {
    checkedOnce = true;
    showRevealAnimation = false;

    if (gridsEqual(guess, next)) {
      if (solvedThisPuzzle || revealedThisPuzzle) {
        setStatus('Still correct! This seed is already complete. Try a new seed for more eco points.', 'success');
        return;
      }

      const basePoints = seed.length * 10;
      const bonus = Math.min(25, streak * 5);
      const earned = basePoints + bonus;
      const nextCount = sumGrid(next);

      score += earned;
      streak += 1;
      solvedThisPuzzle = true;
      best = Math.max(best, score);
      saveBestScore(best);
      setStatus(
        `Correct! You grew ${nextCount} living cell${nextCount === 1 ? '' : 's'} in the next generation. +${earned} eco points.`,
        'success'
      );
      leafConfetti();
    } else {
      const misses = countDifferences(guess, next);
      streak = 0;
      setStatus(
        `${misses} square${misses === 1 ? '' : 's'} to revisit. Dashed cells should be alive; rosy cells should be empty.`,
        'error'
      );
    }
  }

  function nextPuzzle() {
    const nextPosition = orderPosition + 1;

    if (nextPosition >= puzzleOrder.length) {
      puzzleOrder = shuffle(puzzles.map((_, index) => index));
      orderPosition = 0;
    } else {
      orderPosition = nextPosition;
    }

    loadPuzzle(puzzleOrder[orderPosition]);
  }

  function clearGuess() {
    guess = blankGrid(seed.length);
    checkedOnce = false;
    showRevealAnimation = false;
    setStatus('Answer grid cleared. Time to count like a mathematician and grow like a garden.');
  }

  function revealNext() {
    guess = cloneGrid(next);
    checkedOnce = true;
    revealedThisPuzzle = true;
    showRevealAnimation = true;
    streak = 0;
    setStatus('Revealed! Study which cells were born, survived, or disappeared, then try a new seed.', 'reveal');
  }

  function toggleHints() {
    hintMode = !hintMode;
    setStatus(
      hintMode
        ? 'Hints on: orange numbers show living neighbors for each seed cell.'
        : 'Hints off. Count the neighbors yourself for full brain power!'
    );
  }

  function seedCellClass(cell: number): string {
    return ['life-cell seed-cell', cell ? 'alive' : '', hintMode ? 'hint' : ''].filter(Boolean).join(' ');
  }

  function answerCellClass(row: number, col: number, cell: number): string {
    const classes = ['life-cell answer-cell'];

    if (cell) classes.push('alive');

    if (checkedOnce) {
      if (guess[row][col] === next[row][col]) classes.push('good');
      else if (guess[row][col] && !next[row][col]) classes.push('wrong');
      else if (!guess[row][col] && next[row][col]) classes.push('missed');
    }

    if (showRevealAnimation) classes.push('revealed');

    return classes.join(' ');
  }

  function answerCellStyle(index: number): string {
    return showRevealAnimation ? `--reveal-delay: ${index * 18}ms;` : '';
  }

  function leafConfetti() {
    const colors = ['#2fb344', '#9be564', '#ff9f1c', '#2a9d8f', '#e63946'];

    for (let i = 0; i < 34; i += 1) {
      const piece = document.createElement('span');
      piece.className = 'life-confetti';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.animationDelay = `${Math.random() * 240}ms`;
      piece.style.animationDuration = `${900 + Math.random() * 760}ms`;
      piece.style.transform = `rotate(${Math.random() * 180}deg)`;
      document.body.appendChild(piece);
      window.setTimeout(() => piece.remove(), 1900);
    }
  }
</script>

<svelte:head>
  <title>Week 1 · Mathnasium Earth Week Life Lab</title>
  <meta
    name="description"
    content="Week 1 Problem of the Week: predict one step of Conway's Game of Life on a tiny Mathnasium Earth Week grid."
  />
</svelte:head>

<div class="earth-week-page relative min-h-dvh overflow-hidden font-rounded text-[#17312a]">
  {#if showDecorativeCanvases}
    <LifeCanvas
      class="pointer-events-none fixed inset-0 z-0 h-svh w-screen opacity-25 [filter:saturate(1.25)]"
      cell={18}
      chance={0.17}
      fade={true}
      stepEvery={6}
      palette={['rgba(47,179,68,0.82)', 'rgba(155,229,100,0.72)', 'rgba(255,159,28,0.62)']}
      hoverSpawn={true}
      hoverBrush={1}
    />
  {/if}

  <main class="relative z-10 mx-auto w-[min(1180px,calc(100%-20px))] py-3 sm:py-7 lg:py-8">
    <nav class="mb-4 flex items-center justify-between gap-4 text-sm font-black text-emerald-950/80">
      <a class="min-h-11 rounded-full bg-white/70 px-4 py-2.5 no-underline shadow-sm ring-1 ring-emerald-900/10 transition hover:bg-white" href={resolve('/')}>
        ← All weeks
      </a>
      <a class="min-h-11 rounded-full bg-white/70 px-4 py-2.5 no-underline shadow-sm ring-1 ring-emerald-900/10 transition hover:bg-white" href={resolve('/latest/')}>
        Latest
      </a>
    </nav>

    <section class="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]" aria-labelledby="pageTitle">
      <div class="relative overflow-hidden rounded-3xl border border-emerald-950/10 bg-white/85 p-4 shadow-[0_18px_46px_rgba(6,47,34,0.14)] backdrop-blur-xl sm:rounded-[2rem] sm:p-8 sm:shadow-[0_24px_70px_rgba(6,47,34,0.18)] lg:p-10">
        <div class="pointer-events-none absolute -right-24 -top-24 hidden h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(47,179,68,0.26),rgba(255,159,28,0.08)_55%,transparent_70%)] sm:block"></div>
        <div class="relative flex flex-wrap items-center gap-4">
          <div class="grid h-12 w-12 rotate-[-4deg] place-items-center rounded-2xl bg-gradient-to-br from-[#e63946] to-[#ff9f1c] text-2xl font-black text-white shadow-[0_12px_30px_rgba(230,57,70,0.24)] sm:h-14 sm:w-14 sm:text-3xl" aria-hidden="true">
            M
          </div>
          <div>
            <p class="m-0 text-xs font-black uppercase text-emerald-900">Mathnasium Earth Week</p>
            <h1 id="pageTitle" class="m-0 max-w-3xl text-4xl font-black leading-none text-[#0b5135] sm:text-6xl lg:text-7xl">
              <span class="text-[#e63946]">Math</span><span class="text-[#2fb344]"> × Earth</span><br />
              <span class="text-[#0b5135]">Life Lab</span>
            </h1>
          </div>
        </div>
        <p class="relative mt-4 max-w-3xl text-base font-bold leading-7 text-[#24463d] sm:mt-5 sm:text-lg">
          Count neighbors, predict the next generation, and grow the grid one step at a time. The seed pattern is always 5×5 or smaller; click the empty grid to enter what you think comes next.
        </p>
        <div class="relative mt-6 flex flex-wrap gap-2.5" aria-label="Game highlights">
          <span class="max-w-full rounded-full border border-emerald-950/10 bg-white/70 px-3 py-2 text-sm font-black leading-tight text-emerald-900">🌎 Earth Week puzzle</span>
          <span class="max-w-full rounded-full border border-emerald-950/10 bg-white/70 px-3 py-2 text-sm font-black leading-tight text-emerald-900">🧮 Neighbor-count math</span>
          <span class="max-w-full rounded-full border border-emerald-950/10 bg-white/70 px-3 py-2 text-sm font-black leading-tight text-emerald-900">🌱 Conway’s Game of Life</span>
        </div>
      </div>

      <aside class="relative overflow-hidden rounded-3xl border border-emerald-950/10 bg-white/85 p-4 shadow-[0_18px_46px_rgba(6,47,34,0.14)] backdrop-blur-xl sm:rounded-[2rem] sm:p-7 sm:shadow-[0_24px_70px_rgba(6,47,34,0.18)]" aria-labelledby="rulesTitle">
        <div class="pointer-events-none absolute -bottom-7 -right-2 text-[7rem] font-black leading-none text-emerald-500/10" aria-hidden="true">× +=</div>
        <h2 id="rulesTitle" class="relative m-0 text-xl font-black text-[#0b5135] sm:text-2xl">One-step Life rules</h2>
        <p class="relative mb-4 mt-2 text-base font-extrabold leading-6 text-[#3e5f55]">For each square, count the eight touching neighbors.</p>
        <ul class="relative grid gap-2.5 p-0 text-sm font-black leading-5 text-emerald-950 sm:text-base">
          <li class="grid grid-cols-[auto_1fr] items-start gap-3 rounded-2xl border border-emerald-500/15 bg-emerald-50/75 p-3">
            <span class="rounded-full bg-[#0b5135] px-2.5 py-1 text-xs text-white">2–3</span>
            <span>A living cell survives with 2 or 3 living neighbors.</span>
          </li>
          <li class="grid grid-cols-[auto_1fr] items-start gap-3 rounded-2xl border border-emerald-500/15 bg-emerald-50/75 p-3">
            <span class="rounded-full bg-[#0b5135] px-2.5 py-1 text-xs text-white">3</span>
            <span>An empty cell is born with exactly 3 living neighbors.</span>
          </li>
          <li class="grid grid-cols-[auto_1fr] items-start gap-3 rounded-2xl border border-emerald-500/15 bg-emerald-50/75 p-3">
            <span class="rounded-full bg-[#0b5135] px-2.5 py-1 text-xs text-white">0–8</span>
            <span>All other cells are empty in the next pattern.</span>
          </li>
        </ul>
      </aside>
    </section>

    <section class="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
      <section class="rounded-3xl border border-emerald-950/10 bg-white/90 p-3 shadow-[0_18px_46px_rgba(6,47,34,0.14)] backdrop-blur-xl sm:rounded-[2rem] sm:p-7 sm:shadow-[0_24px_70px_rgba(6,47,34,0.18)]" aria-labelledby="puzzleTitle">
        <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p class="m-0 text-xs font-black uppercase text-[#5c756d]">{roundLabel}</p>
            <h2 id="puzzleTitle" class="m-0 mt-2 text-3xl font-black leading-none text-[#0b5135] sm:text-5xl">{currentPuzzle.name}</h2>
          </div>
          <div class="grid w-full grid-cols-3 gap-1.5 text-center sm:w-auto sm:gap-2.5">
            <div class="min-w-0 rounded-2xl border border-emerald-950/10 bg-white/80 px-2 py-2.5 shadow-inner sm:min-w-24 sm:rounded-3xl sm:px-4 sm:py-3">
              <strong class="block text-xl font-black leading-none text-[#0b5135] sm:text-2xl">{score}</strong>
              <span class="mt-1 block text-[0.62rem] font-black uppercase leading-3 text-[#637970] sm:text-[0.68rem]">Eco points</span>
            </div>
            <div class="min-w-0 rounded-2xl border border-emerald-950/10 bg-white/80 px-2 py-2.5 shadow-inner sm:min-w-24 sm:rounded-3xl sm:px-4 sm:py-3">
              <strong class="block text-xl font-black leading-none text-[#0b5135] sm:text-2xl">{streak}</strong>
              <span class="mt-1 block text-[0.62rem] font-black uppercase leading-3 text-[#637970] sm:text-[0.68rem]">Streak</span>
            </div>
            <div class="min-w-0 rounded-2xl border border-emerald-950/10 bg-white/80 px-2 py-2.5 shadow-inner sm:min-w-24 sm:rounded-3xl sm:px-4 sm:py-3">
              <strong class="block text-xl font-black leading-none text-[#0b5135] sm:text-2xl">{best}</strong>
              <span class="mt-1 block text-[0.62rem] font-black uppercase leading-3 text-[#637970] sm:text-[0.68rem]">Best</span>
            </div>
          </div>
        </div>

        <div class="mt-5 grid min-w-0 items-center gap-5 sm:mt-7 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-6">
          <div class="grid-panel min-w-0 rounded-3xl border border-emerald-950/10 bg-[rgba(239,255,244,0.7)] p-2.5 shadow-inner sm:rounded-[1.75rem] sm:p-5">
            <div class="mb-3 flex items-center justify-between gap-2 px-1 text-[#0b5135]">
              <span class="text-base font-black sm:text-xl">Seed grid</span>
              <small class="text-right text-[0.68rem] font-black uppercase leading-3 text-[#687d74] sm:text-xs">{seedSize}×{seedSize}</small>
            </div>
            <div class="life-grid" style={gridStyle} aria-label="Seed grid">
              {#each seed as row, r (r)}
                {#each row as cell, c (c)}
                  <button
                    type="button"
                    class={seedCellClass(cell)}
                    aria-label={`Seed row ${r + 1}, column ${c + 1}: ${cell ? 'alive' : 'empty'}, ${countNeighbors(seed, r, c)} live neighbors`}
                    onclick={() => inspectCell(r, c)}
                  >
                    {#if hintMode}
                      <span class="neighbor-count">{countNeighbors(seed, r, c)}</span>
                    {/if}
                  </button>
                {/each}
              {/each}
            </div>
          </div>

          <div class="mx-auto grid h-12 w-12 rotate-90 place-items-center rounded-full bg-gradient-to-br from-[#0b6f3b] to-[#2fb344] text-3xl font-black leading-none text-white shadow-[0_14px_34px_rgba(11,111,59,0.28)] sm:h-[74px] sm:w-[74px] sm:text-5xl lg:h-[86px] lg:w-[86px] lg:rotate-0" aria-hidden="true">
            →
          </div>

          <div class="grid-panel min-w-0 rounded-3xl border border-emerald-950/10 bg-[rgba(239,255,244,0.7)] p-2.5 shadow-inner sm:rounded-[1.75rem] sm:p-5">
            <div class="mb-3 flex items-center justify-between gap-2 px-1 text-[#0b5135]">
              <span class="text-base font-black sm:text-xl">Your next state</span>
              <small class="max-w-[7rem] text-right text-[0.68rem] font-black uppercase leading-3 text-[#687d74] sm:max-w-none sm:text-xs">Click leaves on/off</small>
            </div>
            <div class="life-grid" style={gridStyle} aria-label="Clickable answer grid">
              {#each guess as row, r (r)}
                {#each row as cell, c (c)}
                  <button
                    type="button"
                    class={answerCellClass(r, c, cell)}
                    style={answerCellStyle(r * seedSize + c)}
                    aria-pressed={cell ? 'true' : 'false'}
                    aria-label={`Answer row ${r + 1}, column ${c + 1}: ${cell ? 'alive' : 'empty'}`}
                    onclick={() => toggleGuess(r, c)}
                  ></button>
                {/each}
              {/each}
            </div>
          </div>
        </div>

        <div class="mt-7 border-t border-emerald-950/10 pt-5">
          <div class="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3" aria-label="Puzzle controls">
            <button class="action primary col-span-2 w-full sm:col-span-1 sm:w-auto" type="button" onclick={checkAnswer}>Check answer</button>
            <button class="action secondary w-full sm:w-auto" type="button" onclick={nextPuzzle}>New seed</button>
            <button class="action secondary w-full sm:w-auto" type="button" onclick={clearGuess}>Clear grid</button>
            <button class="action hint-action w-full sm:w-auto" type="button" onclick={toggleHints}>{hintMode ? 'Hide hints' : 'Neighbor hints'}</button>
            <button class="action secondary w-full sm:w-auto" type="button" onclick={revealNext}>Reveal next</button>
          </div>
          <div class={statusClasses} role="status" aria-live="polite">{status.message}</div>
        </div>

        <div class="mt-4 rounded-2xl border border-emerald-950/10 bg-white/70 p-4 text-sm font-extrabold leading-6 text-[#315249] shadow-inner sm:text-base">
          {inspectorMessage}
        </div>
      </section>

      <aside class="grid content-start gap-4 sm:gap-5" aria-label="Decorative Game of Life simulations and legend">
        {#if showDecorativeCanvases}
          <section class="rounded-[1.75rem] border border-emerald-950/10 bg-white/90 p-5 shadow-[0_24px_70px_rgba(6,47,34,0.16)] backdrop-blur-xl">
            <h3 class="m-0 text-2xl font-black text-[#0b5135]">Living soil</h3>
            <p class="mb-4 mt-3 text-base font-extrabold leading-6 text-[#3e5f55]">Tiny colonies evolve in the background while you solve.</p>
            <LifeCanvas
              class="mini-canvas h-52 w-full overflow-hidden rounded-3xl bg-gradient-to-br from-[#1e6a45] to-[#27553e]"
              cell={10}
              chance={0.27}
              stepEvery={5}
              palette={['#9be564', '#2fb344', '#ffd166']}
              seedPattern={[glider, beacon]}
              restartKey={soilRestartKey}
              hoverSpawn={true}
              hoverBrush={1}
            />
            <button class="mt-3 min-h-11 rounded-full border border-emerald-400/25 bg-emerald-50 px-4 py-2 text-sm font-black text-[#0b5135] transition hover:bg-emerald-100" type="button" onclick={() => (soilRestartKey += 1)}>
              Regrow animation
            </button>
          </section>

          <section class="rounded-[1.75rem] border border-emerald-950/10 bg-white/90 p-5 shadow-[0_24px_70px_rgba(6,47,34,0.16)] backdrop-blur-xl">
            <h3 class="m-0 text-2xl font-black text-[#0b5135]">Pollinator patch</h3>
            <p class="mb-4 mt-3 text-base font-extrabold leading-6 text-[#3e5f55]">Oscillators and gliders make the page feel alive.</p>
            <LifeCanvas
              class="mini-canvas h-52 w-full overflow-hidden rounded-3xl bg-gradient-to-br from-[#1e6a45] to-[#27553e]"
              cell={10}
              chance={0.18}
              stepEvery={4}
              palette={['#dff8ff', '#9be564', '#ff9f1c']}
              seedPattern={[glider, blinker, beacon]}
              restartKey={patchRestartKey}
              hoverSpawn={true}
              hoverBrush={1}
            />
            <button class="mt-3 min-h-11 rounded-full border border-emerald-400/25 bg-emerald-50 px-4 py-2 text-sm font-black text-[#0b5135] transition hover:bg-emerald-100" type="button" onclick={() => (patchRestartKey += 1)}>
              Refresh patch
            </button>
          </section>
        {/if}

        <section class="rounded-3xl border border-emerald-950/10 bg-white/90 p-4 shadow-[0_18px_46px_rgba(6,47,34,0.14)] backdrop-blur-xl sm:rounded-[1.75rem] sm:p-5 sm:shadow-[0_24px_70px_rgba(6,47,34,0.16)]">
          <h3 class="m-0 text-xl font-black text-[#0b5135] sm:text-2xl">Legend</h3>
          <ul class="mt-4 grid gap-3 p-0 text-sm font-black text-[#315249]">
            <li class="flex items-center gap-3"><span class="legend-swatch live"></span> Living cell / leaf</li>
            <li class="flex items-center gap-3"><span class="legend-swatch"></span> Empty cell</li>
            <li class="flex items-center gap-3"><span class="legend-swatch birth"></span> Missed birth after checking</li>
            <li class="flex items-center gap-3"><span class="legend-swatch oops"></span> Extra leaf after checking</li>
          </ul>
        </section>
      </aside>
    </section>

    <p class="mb-0 mt-6 text-center text-sm font-black text-emerald-950/65">Earth Week challenge: every correct generation earns a virtual sapling. Count carefully!</p>
  </main>
</div>

<style lang="postcss">
  .earth-week-page {
    background:
      radial-gradient(circle at top left, rgba(255, 209, 102, 0.7), transparent 32rem),
      radial-gradient(circle at 85% 15%, rgba(155, 229, 100, 0.55), transparent 31rem),
      linear-gradient(135deg, #effff4 0%, #dff8ff 48%, #fff8e7 100%);
  }

  .life-grid {
    --grid-gap: clamp(0.25rem, 0.8vw, 0.45rem);
    --grid-pad: clamp(0.35rem, 0.9vw, 0.65rem);
    width: min(100%, var(--grid-target));
    max-width: 100%;
    aspect-ratio: 1 / 1;
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    gap: var(--grid-gap);
    padding: var(--grid-pad);
    margin-inline: auto;
    border: 1px solid rgba(11, 81, 53, 0.12);
    border-radius: clamp(1.35rem, 3vw, 2rem);
    background:
      linear-gradient(145deg, rgba(255,255,255,0.74), rgba(209,245,219,0.62)),
      repeating-linear-gradient(45deg, rgba(11,81,53,0.025) 0 10px, transparent 10px 20px);
    box-shadow: inset 0 0 0 1px rgba(255,255,255,0.42), 0 12px 28px rgba(6,47,34,0.08);
    overflow: hidden;
  }

  .life-cell {
    position: relative;
    min-width: 0;
    min-height: 0;
    appearance: none;
    border: 1px solid rgba(11, 81, 53, 0.1);
    border-radius: clamp(0.8rem, 2.1vw, 1.2rem);
    background: linear-gradient(145deg, rgba(255,255,255,0.96), rgba(234,249,238,0.88));
    box-shadow: inset 0 -8px 16px rgba(11,81,53,0.04), 0 5px 14px rgba(6,47,34,0.06);
    cursor: pointer;
    transition:
      transform 140ms ease,
      box-shadow 140ms ease,
      background 140ms ease,
      border-color 140ms ease;
    touch-action: manipulation;
  }

  .life-cell:active {
    transform: scale(0.98);
  }

  .life-cell:focus-visible {
    outline: none;
    box-shadow: 0 0 0 4px rgba(255, 159, 28, 0.32), inset 0 -8px 16px rgba(11,81,53,0.04);
  }

  .life-cell.alive {
    border-color: rgba(47, 179, 68, 0.62);
    background:
      radial-gradient(circle at 34% 30%, rgba(213,255,196,0.9) 0 18%, transparent 19%),
      linear-gradient(135deg, #9be564, #2fb344 55%, #14843f);
    box-shadow: inset 0 10px 18px rgba(255,255,255,0.2), inset 0 -12px 18px rgba(6,47,34,0.22), 0 7px 16px rgba(47,179,68,0.24);
  }

  .life-cell.alive::after {
    content: '';
    position: absolute;
    z-index: 0;
    inset: 20% 28% 20% 28%;
    border-radius: 999px 0 999px 0;
    background: rgba(255,255,255,0.47);
    transform: rotate(23deg);
  }

  .neighbor-count {
    position: absolute;
    z-index: 2;
    inset: auto 0.25rem 0.18rem auto;
    display: grid;
    min-width: 1.25rem;
    height: 1.25rem;
    place-items: center;
    border-radius: 999px;
    background: #ff9f1c;
    color: #552406;
    font-size: 0.72rem;
    font-weight: 1000;
    line-height: 1;
    box-shadow: 0 4px 9px rgba(255,159,28,0.28);
  }

  .answer-cell.missed {
    border: 2px dashed #ff9f1c;
    background: rgba(255, 209, 102, 0.32);
  }

  .answer-cell.wrong {
    border-color: rgba(230, 57, 70, 0.72);
    background:
      radial-gradient(circle at 34% 30%, rgba(255,255,255,0.45) 0 18%, transparent 19%),
      linear-gradient(135deg, #ff9aa2, #e63946);
  }

  .answer-cell.good {
    outline: 2px solid rgba(47, 179, 68, 0.24);
    outline-offset: -4px;
  }

  .answer-cell.revealed {
    animation: pop-cell 520ms cubic-bezier(.18,.9,.18,1.25) both;
    animation-delay: var(--reveal-delay, 0ms);
  }

  .action {
    display: inline-flex;
    min-height: 2.75rem;
    align-items: center;
    justify-content: center;
    border: 0;
    border-radius: 999px;
    padding: 0.85rem 1.25rem;
    font-weight: 1000;
    line-height: 1.1;
    text-align: center;
    color: #0b5135;
    background: white;
    box-shadow: inset 0 0 0 1px rgba(11,81,53,0.13), 0 8px 16px rgba(6,47,34,0.06);
    transition: transform 140ms ease, box-shadow 140ms ease, background 140ms ease;
    touch-action: manipulation;
  }

  .action:active {
    transform: translateY(1px);
  }

  .action:focus-visible {
    outline: none;
    box-shadow: 0 0 0 4px rgba(255, 159, 28, 0.32), inset 0 0 0 1px rgba(11,81,53,0.13);
  }

  .action.primary {
    color: white;
    background: linear-gradient(135deg, #0b6f3b, #2fb344);
  }

  .action.hint-action {
    color: #6f2d00;
    background: #ffdfb0;
    box-shadow: inset 0 0 0 1px rgba(255,159,28,0.42), 0 8px 16px rgba(255,159,28,0.08);
  }

  .legend-swatch {
    width: 1.25rem;
    height: 1.25rem;
    flex: 0 0 auto;
    border: 1px solid rgba(11, 81, 53, 0.16);
    border-radius: 0.4rem;
    background: linear-gradient(145deg, rgba(255,255,255,0.96), rgba(234,249,238,0.88));
  }

  .legend-swatch.live {
    background: linear-gradient(135deg, #9be564, #2fb344 55%, #14843f);
  }

  .legend-swatch.birth {
    border: 2px dashed #ff9f1c;
    background: rgba(255, 209, 102, 0.32);
  }

  .legend-swatch.oops {
    border-color: rgba(230, 57, 70, 0.72);
    background: linear-gradient(135deg, #ff9aa2, #e63946);
  }

  :global(.life-confetti) {
    position: fixed;
    top: -24px;
    z-index: 100;
    width: 14px;
    height: 22px;
    border-radius: 999px 0 999px 0;
    pointer-events: none;
    animation: leaf-fall 1.2s ease-in forwards;
  }

  @keyframes leaf-fall {
    0% {
      translate: 0 -10vh;
      rotate: 0deg;
      opacity: 1;
    }
    100% {
      translate: 0 110vh;
      rotate: 560deg;
      opacity: 0;
    }
  }

  @keyframes pop-cell {
    0% { transform: scale(0.72); }
    65% { transform: scale(1.08); }
    100% { transform: scale(1); }
  }

  @media (hover: hover) and (pointer: fine) {
    .life-cell:hover {
      transform: translateY(-1px) scale(1.02);
      border-color: rgba(47, 179, 68, 0.32);
    }

    .action:hover {
      transform: translateY(-1px);
      box-shadow: inset 0 0 0 1px rgba(11,81,53,0.13), 0 12px 20px rgba(6,47,34,0.1);
    }
  }

  @media (max-width: 440px) {
    .life-grid {
      --grid-gap: 0.25rem;
      --grid-pad: 0.35rem;
      border-radius: 1.15rem;
    }

    .life-cell {
      border-radius: 0.9rem;
    }

    .neighbor-count {
      min-width: 1rem;
      height: 1rem;
      font-size: 0.64rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .mini-canvas,
    :global(.life-confetti) {
      display: none;
    }

    .life-cell,
    .action,
    .answer-cell.revealed {
      transition: none;
      animation: none;
    }
  }
</style>
