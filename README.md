# Mathnasium Problem of the Week

A static Svelte 5 + Tailwind CSS site for weekly interactive Mathnasium-style problems. It is set up for Bun, SvelteKit routing, and static export.

## Routes

- `/` — minimalist landing page and archive, intentionally not themed like any one week
- `/latest/` — sends visitors to the highest-numbered week in `src/lib/weeks.ts`
- `/week/1/` — Week 1: Mathnasium Earth Week Life Lab

## Run with Bun

```bash
bun install
bun run dev
```

For Bun's own runtime execution path for the Vite dev server:

```bash
bun --bun run dev
```

## Build a static site

```bash
bun run build
```

The static output is generated in `build/`. This zip also includes a prebuilt `build/` folder.

## Add a new week

1. Add metadata to `src/lib/weeks.ts` with a numeric `number` value and a path like `/week/2/`.
2. Add the interactive component under `src/lib/problems/week2/`.
3. Wire that component in `src/routes/week/[week]/+page.svelte`.

`latestWeek` is calculated with numeric comparison, so Week 10 correctly sorts after Week 9 instead of between Week 1 and Week 2.

## Notes

- Svelte 5 runes are used in the interactive components.
- Tailwind CSS is configured through PostCSS and `tailwind.config.js`.
- `@sveltejs/adapter-static` prerenders the routes into plain static files.
- No Bun lockfile is pre-generated in this zip because Bun was not available in the build environment. Run `bun install` once locally and commit the generated `bun.lock` file.
