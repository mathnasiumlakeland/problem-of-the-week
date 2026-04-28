<script lang="ts">
  import '../app.css';
  import { base } from '$app/paths';
</script>

<svelte:head>
  <link rel="icon" href={`${base}/favicon.svg`} />
</svelte:head>

<slot />
