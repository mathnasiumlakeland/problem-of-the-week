<script lang="ts">
  import { resolve } from '$app/paths';
  import { latestWeek, sortedWeeks } from '$lib/weeks';

  const latestHref = resolve(latestWeek.path);
</script>

<svelte:head>
  <title>Problem of the Week</title>
  <meta name="description" content="A simple index of weekly interactive Mathnasium-style problems." />
</svelte:head>

<main class="min-h-dvh bg-[#f7f7f4] px-4 py-6 text-neutral-950 sm:px-8 sm:py-8 lg:px-12">
  <div class="mx-auto max-w-5xl">
    <header class="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-950/15 pb-5 text-xs font-semibold uppercase text-neutral-600 sm:gap-6 sm:text-sm">
      <a class="no-underline hover:text-neutral-950" href={resolve('/')}>Problem of the Week</a>
      <a class="no-underline hover:text-neutral-950" href={resolve('/latest/')}>Latest</a>
    </header>

    <section class="py-14 sm:py-24 lg:py-32">
      <p class="mb-4 text-xs font-semibold uppercase text-neutral-500 sm:mb-5 sm:text-sm">Mathnasium</p>
      <h1 class="max-w-4xl text-5xl font-semibold leading-none text-neutral-950 sm:text-7xl lg:text-8xl">
        Problem of the Week
      </h1>
      <p class="mt-6 max-w-2xl text-lg leading-7 text-neutral-700 sm:mt-8 sm:text-2xl sm:leading-9">
        One focused interactive problem each week. Each week can have its own theme, colors, and mechanics.
      </p>
      <div class="mt-9 flex flex-col items-start gap-4 text-base font-semibold sm:mt-12 sm:flex-row sm:gap-x-8 sm:text-lg">
        <a class="underline hover:text-neutral-600" href={latestHref}>Open latest</a>
        <a class="underline hover:text-neutral-600" href="#archive">Browse archive</a>
      </div>
    </section>

    <section id="archive" class="border-t border-neutral-950/15 py-8" aria-labelledby="archiveTitle">
      <div class="mb-8 flex flex-col items-start gap-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
        <h2 id="archiveTitle" class="m-0 text-2xl font-semibold">Archive</h2>
        <p class="m-0 text-sm text-neutral-500">/latest points to Week {latestWeek.number}</p>
      </div>

      <ol class="m-0 list-none p-0">
        {#each sortedWeeks as week (week.number)}
          <li class="grid gap-3 border-b border-neutral-950/15 py-5 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:items-baseline">
            <span class="text-sm font-semibold uppercase text-neutral-500">Week {week.number}</span>
            <div>
              <a class="text-xl font-semibold text-neutral-950 underline decoration-neutral-950/25 underline-offset-4 hover:decoration-neutral-950 sm:text-2xl" href={resolve(week.path)}>
                {week.landingTitle ?? week.shortTitle}
              </a>
              <p class="mb-0 mt-2 max-w-2xl text-base leading-7 text-neutral-700">{week.summary}</p>
            </div>
            <span class="text-sm font-medium text-neutral-500">{week.theme}</span>
          </li>
        {/each}
      </ol>
    </section>
  </div>
</main>
