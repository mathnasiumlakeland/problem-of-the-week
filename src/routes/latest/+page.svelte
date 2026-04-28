<script lang="ts">
  import { resolve } from '$app/paths';
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  let target = $derived(resolve(data.latestWeek.path));

  onMount(() => {
    goto(resolve(data.latestWeek.path), { replaceState: true, noScroll: true });
  });
</script>

<svelte:head>
  <title>Latest problem</title>
  <meta http-equiv="refresh" content={`0; url=${target}`} />
  <link rel="canonical" href={target} />
</svelte:head>

<main class="min-h-dvh bg-[#f7f7f4] px-4 py-10 text-neutral-950 sm:px-5 sm:py-12">
  <div class="mx-auto max-w-3xl border-t border-neutral-950/15 pt-8">
    <p class="text-sm font-semibold uppercase text-neutral-500">Latest</p>
    <h1 class="text-4xl font-semibold leading-tight sm:text-5xl">Sending you to Week {data.latestWeek.number}.</h1>
    <p class="mt-6 text-lg leading-8 text-neutral-700">
      If it does not move automatically, <a class="underline" href={resolve(data.latestWeek.path)}>open {data.latestWeek.shortTitle}</a>.
    </p>
  </div>
</main>
