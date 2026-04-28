<script lang="ts">
  import Week1GameOfLife from '$lib/problems/week1/Week1GameOfLife.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head>
  <title>{data.week.shortTitle} · Week {data.week.number} · Problem of the Week</title>
  <meta name="description" content={data.week.summary} />
</svelte:head>

{#if data.week.number === 1}
  <Week1GameOfLife />
{:else}
  <main class="min-h-dvh bg-[#f7f7f4] px-5 py-12 text-neutral-950">
    <div class="mx-auto max-w-3xl border-t border-neutral-950/15 pt-8">
      <p class="text-sm font-semibold uppercase tracking-[0.2em] text-neutral-500">Week {data.week.number}</p>
      <h1 class="text-5xl font-semibold tracking-[-0.06em]">{data.week.shortTitle}</h1>
      <p class="mt-6 text-lg leading-8 text-neutral-700">This week exists in the archive, but its interactive component has not been connected yet.</p>
    </div>
  </main>
{/if}
